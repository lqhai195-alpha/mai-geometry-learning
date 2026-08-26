import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, learningUsers, teacherInvites, teacherProfiles } from '@/db/schema'
import { findLearningUserByUsername, hashPassword, requireLearningRole } from '@/lib/learningAuth'
import { generateTeacherCode, generateTemporaryPassword } from '@/lib/studentAccount'
import {
  formatTeacherName,
  normalizeTeacherName,
  type TeacherTitle,
} from '@/lib/teacherIdentity'
import { formatVietnamMobileNumber, normalizeVietnamMobileNumber } from '@/lib/vietnamPhone'
import { canAccessManagement } from '@/modules/identity/domain/managementAuthorization'
import {
  createTeacherInvite,
  isLegacyTeacherCodeEnabled,
} from '@/modules/identity/infrastructure/teacherInvite'

export const runtime = 'nodejs'

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,32}$/),
  teacherTitle: z.enum(['thay', 'co']),
  phoneNumber: z.string().trim().min(9).max(24),
})

async function createUniqueTeacherCode(): Promise<string | null> {
  if (!isDbConfigured()) return null
  for (let attempt = 0; attempt < 64; attempt += 1) {
    const code = generateTeacherCode()
    const [existing] = await db.select({ userId: teacherProfiles.userId })
      .from(teacherProfiles).where(eq(teacherProfiles.teacherCode, code)).limit(1)
    if (!existing) return code
  }
  return null
}

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('admin')
  if (!auth.ok || auth.session.role !== 'admin' || !canAccessManagement(auth.session)) {
    return NextResponse.json({ error: 'Chỉ quản trị viên được tạo tài khoản giáo viên.' }, { status: 403 })
  }

  const rateLimit = await consumeRateLimit({
    key: `create-teacher:${auth.session.id}`,
    limit: 30,
    windowMs: 60 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Đã tạo quá nhiều tài khoản. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
    )
  }

  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Thông tin giáo viên không hợp lệ.' }, { status: 400 })
  if (await findLearningUserByUsername(parsed.data.username)) {
    return NextResponse.json({ error: 'Tên đăng nhập này đã tồn tại.' }, { status: 409 })
  }

  const normalizedName = normalizeTeacherName(parsed.data.name)
  if (normalizedName.length < 2) {
    return NextResponse.json({ error: 'Họ tên giáo viên không hợp lệ.' }, { status: 400 })
  }
  const phoneNumber = normalizeVietnamMobileNumber(parsed.data.phoneNumber)
  if (!phoneNumber) {
    return NextResponse.json({ error: 'Số liên hệ phải là số di động Việt Nam hợp lệ.' }, { status: 400 })
  }

  const teacherCode = await createUniqueTeacherCode()
  if (!teacherCode) return NextResponse.json({ error: 'Chưa tạo được mã giáo viên an toàn.' }, { status: 503 })
  const temporaryPassword = generateTemporaryPassword()
  const now = Math.floor(Date.now() / 1000)
  const expiresAt = now + 24 * 60 * 60
  const teacher = {
    id: crypto.randomUUID(),
    name: normalizedName,
    username: parsed.data.username,
    email: `${parsed.data.username}@teacher.local.invalid`,
    passwordHash: hashPassword(temporaryPassword),
    role: 'teacher' as const,
    status: 'active',
    passwordVersion: 1,
    mustChangePassword: 1,
    temporaryPasswordExpiresAt: expiresAt,
    phoneNumber,
  }
  const teacherInvite = createTeacherInvite({
    teacherId: teacher.id,
    createdBy: auth.session.id,
    maxUses: 100,
    now,
  })

  await db.transaction(async (tx) => {
    await tx.insert(learningUsers).values(teacher)
    await tx.insert(teacherProfiles).values({
      userId: teacher.id,
      teacherCode,
      teacherTitle: parsed.data.teacherTitle,
    })
    await tx.insert(teacherInvites).values(teacherInvite.record)
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId: auth.session.id,
      targetUserId: teacher.id,
      action: 'teacher_account_created',
      metadata: JSON.stringify({
        teacherTitle: parsed.data.teacherTitle,
        temporaryPasswordExpiresAt: expiresAt,
        inviteId: teacherInvite.record.id,
        inviteExpiresAt: teacherInvite.record.expiresAt,
        inviteMaxUses: teacherInvite.record.maxUses,
      }),
    })
  })

  return NextResponse.json({
    teacher: {
      id: teacher.id,
      name: formatTeacherName(teacher.name, parsed.data.teacherTitle as TeacherTitle),
      username: teacher.username,
      teacherCode: isLegacyTeacherCodeEnabled() ? teacherCode : null,
      teacherTitle: parsed.data.teacherTitle,
      phoneNumber,
      displayPhone: formatVietnamMobileNumber(phoneNumber),
    },
    temporaryPassword,
    expiresAt,
    teacherInvite: {
      token: teacherInvite.token,
      expiresAt: teacherInvite.record.expiresAt,
      maxUses: teacherInvite.record.maxUses,
    },
  }, { status: 201 })
}
