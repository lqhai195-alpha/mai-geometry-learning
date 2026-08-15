import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, learningUsers, studentProfiles, teacherProfiles } from '@/db/schema'
import { findLearningUserByUsername, requireLearningRole } from '@/lib/learningAuth'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'
import { getManagedStudentDetails } from '@/modules/identity/infrastructure/managementRepository'
import { canAccessManagement } from '@/modules/identity/domain/managementAuthorization'

export const runtime = 'nodejs'
type Context = { params: Promise<{ studentId: string }> }

const updateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,32}$/),
  teacherId: z.string().uuid(),
})

export async function GET(_request: Request, context: Context) {
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  if (!canAccessManagement(auth.session)) {
    return NextResponse.json({ error: 'Tài khoản này không có quyền xem học sinh.' }, { status: 403 })
  }

  const { studentId } = await context.params
  const details = await getManagedStudentDetails(auth.session, studentId)
  if (details === 'forbidden') return NextResponse.json({ error: 'Học sinh này không thuộc phạm vi quản lý.' }, { status: 403 })
  if (!details) return NextResponse.json({ error: 'Không tìm thấy học sinh.' }, { status: 404 })
  return NextResponse.json({ details })
}

export async function PATCH(request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('admin')
  if (!auth.ok || auth.session.role !== 'admin' || !canAccessManagement(auth.session)) {
    return NextResponse.json({ error: 'Chỉ quản trị viên được sửa tài khoản học sinh.' }, { status: 403 })
  }

  const rateLimit = await consumeRateLimit({
    key: `update-student:${auth.session.id}`,
    limit: 100,
    windowMs: 60 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Đã cập nhật quá nhiều tài khoản. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
    )
  }

  const parsed = updateSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Thông tin học sinh không hợp lệ.' }, { status: 400 })
  const { studentId } = await context.params
  const [target] = await db.select({ id: learningUsers.id }).from(learningUsers)
    .where(and(eq(learningUsers.id, studentId), eq(learningUsers.role, 'student'))).limit(1)
  if (!target) return NextResponse.json({ error: 'Không tìm thấy học sinh.' }, { status: 404 })

  const duplicate = await findLearningUserByUsername(parsed.data.username)
  if (duplicate && duplicate.id !== studentId) {
    return NextResponse.json({ error: 'Tên đăng nhập này đã tồn tại.' }, { status: 409 })
  }
  const [teacher] = await db.select({
    id: learningUsers.id,
    name: learningUsers.name,
    teacherTitle: teacherProfiles.teacherTitle,
  }).from(learningUsers)
    .innerJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
    .where(and(
      eq(learningUsers.id, parsed.data.teacherId),
      eq(learningUsers.role, 'teacher'),
      eq(learningUsers.status, 'active'),
      eq(teacherProfiles.codeStatus, 'active'),
    )).limit(1)
  if (!teacher) return NextResponse.json({ error: 'Giáo viên phụ trách không hợp lệ.' }, { status: 400 })

  const normalizedName = parsed.data.name.replace(/\s+/g, ' ')
  const updatedAt = Math.floor(Date.now() / 1000)
  await db.transaction(async (tx) => {
    await tx.update(learningUsers).set({
      name: normalizedName,
      username: parsed.data.username,
      email: `${parsed.data.username}@student.local.invalid`,
    }).where(eq(learningUsers.id, studentId))
    await tx.update(studentProfiles).set({
      teacherId: teacher.id,
      updatedAt,
    }).where(eq(studentProfiles.userId, studentId))
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId: auth.session.id,
      targetUserId: studentId,
      action: 'student_account_updated',
      metadata: JSON.stringify({ teacherId: teacher.id }),
    })
  })

  return NextResponse.json({
    student: {
      id: studentId,
      name: normalizedName,
      username: parsed.data.username,
      teacherId: teacher.id,
      teacherName: formatTeacherName(
        teacher.name,
        isTeacherTitle(teacher.teacherTitle) ? teacher.teacherTitle : null,
      ),
    },
  })
}
