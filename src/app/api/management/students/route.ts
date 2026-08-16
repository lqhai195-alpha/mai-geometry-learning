import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isManagementV2WriteEnabled } from '@/core/config/managementV2'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, learningUsers, studentProfiles, teacherProfiles } from '@/db/schema'
import { findLearningUserByUsername, hashPassword, requireLearningRole } from '@/lib/learningAuth'
import { generateTemporaryPassword } from '@/lib/studentAccount'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'
import { canAccessManagement } from '@/modules/identity/domain/managementAuthorization'
import { assignStudentToClassroomDual } from '@/modules/management/infrastructure/managementV2Repository'

export const runtime = 'nodejs'

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,32}$/),
  teacherId: z.string().uuid(),
  classroomId: z.string().uuid().nullable().optional(),
})

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('admin')
  if (!auth.ok || auth.session.role !== 'admin' || !canAccessManagement(auth.session)) {
    return NextResponse.json({ error: 'Chỉ quản trị viên được tạo tài khoản học sinh.' }, { status: 403 })
  }

  const rateLimit = await consumeRateLimit({
    key: `create-student:${auth.session.id}`,
    limit: 60,
    windowMs: 60 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Đã tạo quá nhiều tài khoản. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
    )
  }

  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Thông tin học sinh không hợp lệ.' }, { status: 400 })
  if (await findLearningUserByUsername(parsed.data.username)) {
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

  const temporaryPassword = generateTemporaryPassword()
  const expiresAt = Math.floor(Date.now() / 1000) + 24 * 60 * 60
  const student = {
    id: crypto.randomUUID(),
    name: parsed.data.name.replace(/\s+/g, ' '),
    username: parsed.data.username,
    email: `${parsed.data.username}@student.local.invalid`,
    passwordHash: hashPassword(temporaryPassword),
    role: 'student' as const,
    status: 'active',
    passwordVersion: 1,
    mustChangePassword: 1,
    temporaryPasswordExpiresAt: expiresAt,
  }

  await db.transaction(async (tx) => {
    await tx.insert(learningUsers).values(student)
    await tx.insert(studentProfiles).values({ userId: student.id, teacherId: teacher.id })
    if (isManagementV2WriteEnabled() && parsed.data.classroomId) {
      await assignStudentToClassroomDual(tx, {
        classroomId: parsed.data.classroomId,
        studentId: student.id,
        actorId: auth.session.id,
        source: 'admin_assignment',
        now: Math.floor(Date.now() / 1000),
      })
    }
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId: auth.session.id,
      targetUserId: student.id,
      action: 'student_account_created',
      metadata: JSON.stringify({ teacherId: teacher.id, expiresAt }),
    })
  })

  return NextResponse.json({
    student: {
      id: student.id,
      name: student.name,
      username: student.username,
      teacherId: teacher.id,
      teacherName: formatTeacherName(
        teacher.name,
        isTeacherTitle(teacher.teacherTitle) ? teacher.teacherTitle : null,
      ),
      classroomId: parsed.data.classroomId ?? null,
    },
    temporaryPassword,
    expiresAt,
  }, { status: 201 })
}
