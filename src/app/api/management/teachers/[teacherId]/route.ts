import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, learningUsers, teacherProfiles } from '@/db/schema'
import { findLearningUserByUsername, requireLearningRole } from '@/lib/learningAuth'
import { formatTeacherName, normalizeTeacherName } from '@/lib/teacherIdentity'
import { formatVietnamMobileNumber, normalizeVietnamMobileNumber } from '@/lib/vietnamPhone'
import { canAccessManagement } from '@/modules/identity/domain/managementAuthorization'

export const runtime = 'nodejs'
type Context = { params: Promise<{ teacherId: string }> }

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,32}$/),
  teacherTitle: z.enum(['thay', 'co']),
  phoneNumber: z.string().trim().min(9).max(24),
})

export async function PATCH(request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('admin')
  if (!auth.ok || auth.session.role !== 'admin' || !canAccessManagement(auth.session)) {
    return NextResponse.json({ error: 'Chỉ quản trị viên được sửa tài khoản giáo viên.' }, { status: 403 })
  }

  const rateLimit = await consumeRateLimit({
    key: `update-teacher:${auth.session.id}`,
    limit: 60,
    windowMs: 60 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Đã cập nhật quá nhiều tài khoản. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
    )
  }

  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Thông tin giáo viên không hợp lệ.' }, { status: 400 })
  const { teacherId } = await context.params
  const [target] = await db.select({ id: learningUsers.id }).from(learningUsers)
    .where(and(eq(learningUsers.id, teacherId), eq(learningUsers.role, 'teacher'))).limit(1)
  if (!target) return NextResponse.json({ error: 'Không tìm thấy giáo viên.' }, { status: 404 })

  const duplicate = await findLearningUserByUsername(parsed.data.username)
  if (duplicate && duplicate.id !== teacherId) {
    return NextResponse.json({ error: 'Tên đăng nhập này đã tồn tại.' }, { status: 409 })
  }
  const normalizedName = normalizeTeacherName(parsed.data.name)
  const phoneNumber = normalizeVietnamMobileNumber(parsed.data.phoneNumber)
  if (normalizedName.length < 2) return NextResponse.json({ error: 'Họ tên giáo viên không hợp lệ.' }, { status: 400 })
  if (!phoneNumber) return NextResponse.json({ error: 'Số liên hệ phải là số di động Việt Nam hợp lệ.' }, { status: 400 })

  const updatedAt = Math.floor(Date.now() / 1000)
  await db.transaction(async (tx) => {
    await tx.update(learningUsers).set({
      name: normalizedName,
      username: parsed.data.username,
      email: `${parsed.data.username}@teacher.local.invalid`,
      phoneNumber,
    }).where(eq(learningUsers.id, teacherId))
    await tx.update(teacherProfiles).set({
      teacherTitle: parsed.data.teacherTitle,
      updatedAt,
    }).where(eq(teacherProfiles.userId, teacherId))
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId: auth.session.id,
      targetUserId: teacherId,
      action: 'teacher_account_updated',
      metadata: JSON.stringify({ teacherTitle: parsed.data.teacherTitle, phoneUpdated: true }),
    })
  })

  return NextResponse.json({
    teacher: {
      id: teacherId,
      name: formatTeacherName(normalizedName, parsed.data.teacherTitle),
      rawName: normalizedName,
      username: parsed.data.username,
      teacherTitle: parsed.data.teacherTitle,
      phoneNumber,
      displayPhone: formatVietnamMobileNumber(phoneNumber),
    },
  })
}
