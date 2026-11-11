import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isManagementV2WriteEnabled } from '@/core/config/managementV2'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, classroomStudents, learningUsers, studentProfiles } from '@/db/schema'
import { invalidateLearningSessionCache, requireLearningRole } from '@/lib/learningAuth'
import { canAccessManagement, canManageStudent } from '@/modules/identity/domain/managementAuthorization'
import { endActiveStudentMembershipsDual } from '@/modules/management/infrastructure/managementV2Repository'

export const runtime = 'nodejs'
type Context = { params: Promise<{ studentId: string }> }

const schema = z.object({ reason: z.string().trim().min(2).max(160) })

export async function POST(request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  if (!canAccessManagement(auth.session)) {
    return NextResponse.json({ error: 'Tài khoản này không có quyền lưu trữ học sinh.' }, { status: 403 })
  }
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Vui lòng chọn hoặc nhập lý do lưu trữ.' }, { status: 400 })

  const rateLimit = await consumeRateLimit({
    key: `archive-student:${auth.session.id}`,
    limit: 60,
    windowMs: 60 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: 'Đã thực hiện quá nhiều thao tác. Vui lòng thử lại sau.' }, {
      status: 429,
      headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) },
    })
  }

  const { studentId } = await context.params
  const [target] = await db.select({
    id: learningUsers.id,
    username: learningUsers.username,
    status: learningUsers.status,
    passwordVersion: learningUsers.passwordVersion,
    teacherId: studentProfiles.teacherId,
  }).from(learningUsers)
    .innerJoin(studentProfiles, eq(studentProfiles.userId, learningUsers.id))
    .where(and(eq(learningUsers.id, studentId), eq(learningUsers.role, 'student')))
    .limit(1)
  if (!target) return NextResponse.json({ error: 'Không tìm thấy học sinh.' }, { status: 404 })
  if (!canManageStudent(auth.session, target.teacherId)) {
    return NextResponse.json({ error: 'Học sinh này không thuộc phạm vi quản lý.' }, { status: 403 })
  }
  if (target.status === 'archived') return NextResponse.json({ archived: true, alreadyArchived: true })
  if (target.status !== 'active') {
    return NextResponse.json({ error: 'Trạng thái tài khoản hiện tại không thể lưu trữ.' }, { status: 409 })
  }

  const archivedAt = Math.floor(Date.now() / 1000)
  await db.transaction(async (tx) => {
    const memberships = await tx.select({
      id: classroomStudents.id,
      classroomId: classroomStudents.classroomId,
    }).from(classroomStudents).where(eq(classroomStudents.studentId, studentId))
    if (isManagementV2WriteEnabled()) {
      await endActiveStudentMembershipsDual(tx, { studentId, reason: 'student_archived', endedAt: archivedAt })
    } else {
      await tx.delete(classroomStudents).where(eq(classroomStudents.studentId, studentId))
    }
    await tx.update(learningUsers).set({
      status: 'archived',
      archivedUsername: target.username,
      username: `archived-${studentId}`,
      email: `archived-${studentId}@student.local.invalid`,
      passwordVersion: target.passwordVersion + 1,
      archivedAt,
      archivedBy: auth.session.id,
      archiveReason: parsed.data.reason,
    }).where(eq(learningUsers.id, studentId))
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId: auth.session.id,
      targetUserId: studentId,
      action: 'student_account_archived',
      metadata: JSON.stringify({
        actorRole: auth.session.role,
        reason: parsed.data.reason,
        teacherId: target.teacherId,
        removedClassroomIds: memberships.map((membership) => membership.classroomId),
      }),
    })
  })
  invalidateLearningSessionCache(studentId)

  return NextResponse.json({ archived: true, archivedAt })
}
