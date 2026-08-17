import { and, eq, inArray, isNull } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isManagementV2WriteEnabled } from '@/core/config/managementV2'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import {
  adminAuditEvents,
  assignments,
  classrooms,
  classroomStudents,
  learningUsers,
  studentProfiles,
  teacherProfiles,
  classroomTeacherAssignments,
} from '@/db/schema'
import { invalidateLearningSessionCache, requireLearningRole } from '@/lib/learningAuth'
import { canAccessManagement, canManageTeacherLifecycle } from '@/modules/identity/domain/managementAuthorization'

export const runtime = 'nodejs'
type Context = { params: Promise<{ teacherId: string }> }
const TRANSFER_BATCH_SIZE = 200

function batches<T>(items: T[]) {
  const result: T[][] = []
  for (let index = 0; index < items.length; index += TRANSFER_BATCH_SIZE) {
    result.push(items.slice(index, index + TRANSFER_BATCH_SIZE))
  }
  return result
}

const schema = z.object({
  reason: z.string().trim().min(2).max(160),
  replacementTeacherId: z.string().uuid().nullable().optional(),
})

export async function POST(request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('admin')
  if (!auth.ok || !canAccessManagement(auth.session) || !canManageTeacherLifecycle(auth.session)) {
    return NextResponse.json({ error: 'Chỉ quản trị viên được lưu trữ giáo viên.' }, { status: 403 })
  }
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Thông tin lưu trữ giáo viên không hợp lệ.' }, { status: 400 })

  const rateLimit = await consumeRateLimit({
    key: `archive-teacher:${auth.session.id}`,
    limit: 30,
    windowMs: 60 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: 'Đã thực hiện quá nhiều thao tác. Vui lòng thử lại sau.' }, {
      status: 429,
      headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) },
    })
  }

  const { teacherId } = await context.params
  const [target] = await db.select({
    id: learningUsers.id,
    status: learningUsers.status,
    passwordVersion: learningUsers.passwordVersion,
  }).from(learningUsers)
    .innerJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
    .where(and(eq(learningUsers.id, teacherId), eq(learningUsers.role, 'teacher')))
    .limit(1)
  if (!target) return NextResponse.json({ error: 'Không tìm thấy giáo viên.' }, { status: 404 })
  if (target.status === 'archived') return NextResponse.json({ archived: true, alreadyArchived: true })
  if (target.status !== 'active') {
    return NextResponse.json({ error: 'Trạng thái tài khoản hiện tại không thể lưu trữ.' }, { status: 409 })
  }

  const linkedProfiles = await db.select({ studentId: studentProfiles.userId })
    .from(studentProfiles).where(eq(studentProfiles.teacherId, teacherId))
  const studentIds = linkedProfiles.map((profile) => profile.studentId)
  const v2WriteEnabled = isManagementV2WriteEnabled()
  const ownedClassrooms = await db.select({ id: classrooms.id }).from(classrooms)
    .where(v2WriteEnabled
      ? and(eq(classrooms.currentTeacherId, teacherId), inArray(classrooms.status, ['planning', 'active', 'closed']))
      : eq(classrooms.teacherId, teacherId))
  const replacementTeacherId = parsed.data.replacementTeacherId ?? null
  if ((studentIds.length > 0 || (v2WriteEnabled && ownedClassrooms.length > 0)) && !replacementTeacherId) {
    return NextResponse.json({
      error: 'Cần chọn giáo viên tiếp nhận toàn bộ học sinh và lớp học trước khi lưu trữ.',
      studentCount: studentIds.length,
      classroomCount: ownedClassrooms.length,
    }, { status: 409 })
  }
  if (replacementTeacherId === teacherId) {
    return NextResponse.json({ error: 'Giáo viên tiếp nhận phải khác giáo viên đang lưu trữ.' }, { status: 400 })
  }

  if (replacementTeacherId) {
    const [replacement] = await db.select({ id: learningUsers.id }).from(learningUsers)
      .innerJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
      .where(and(
        eq(learningUsers.id, replacementTeacherId),
        eq(learningUsers.role, 'teacher'),
        eq(learningUsers.status, 'active'),
        eq(teacherProfiles.codeStatus, 'active'),
      )).limit(1)
    if (!replacement) return NextResponse.json({ error: 'Giáo viên tiếp nhận không hợp lệ hoặc đã ngừng hoạt động.' }, { status: 400 })
  }

  const archivedAt = Math.floor(Date.now() / 1000)
  let archivedClassroomIds: string[] = []
  let transferredClassroomIds: string[] = []
  let removedMembershipCount = 0
  await db.transaction(async (tx) => {
    const currentOwnedClassrooms = await tx.select({ id: classrooms.id }).from(classrooms)
      .where(v2WriteEnabled
        ? and(eq(classrooms.currentTeacherId, teacherId), inArray(classrooms.status, ['planning', 'active', 'closed']))
        : eq(classrooms.teacherId, teacherId))
    if (v2WriteEnabled) transferredClassroomIds = currentOwnedClassrooms.map((classroom) => classroom.id)
    else archivedClassroomIds = currentOwnedClassrooms.map((classroom) => classroom.id)

    if (studentIds.length > 0 && replacementTeacherId) {
      // Keep each statement comfortably below SQLite/Turso parameter limits.
      for (const studentBatch of batches(studentIds)) {
        const memberships = await tx.select({
          id: classroomStudents.id,
          classroomTeacherId: classrooms.teacherId,
        }).from(classroomStudents)
          .innerJoin(classrooms, eq(classrooms.id, classroomStudents.classroomId))
          .where(inArray(classroomStudents.studentId, studentBatch))
        const membershipIdsToRemove = memberships
          .filter((membership) => membership.classroomTeacherId !== replacementTeacherId)
          .map((membership) => membership.id)
        if (!v2WriteEnabled) removedMembershipCount += membershipIdsToRemove.length
        for (const membershipBatch of batches(membershipIdsToRemove)) {
          if (!v2WriteEnabled) await tx.delete(classroomStudents).where(inArray(classroomStudents.id, membershipBatch))
        }
        await tx.update(studentProfiles).set({
          teacherId: replacementTeacherId,
          updatedAt: archivedAt,
        }).where(inArray(studentProfiles.userId, studentBatch))
        await tx.insert(adminAuditEvents).values(studentBatch.map((studentId) => ({
          id: crypto.randomUUID(),
          actorId: auth.session.id,
          targetUserId: studentId,
          action: 'student_teacher_transferred',
          metadata: JSON.stringify({
            oldTeacherId: teacherId,
            newTeacherId: replacementTeacherId,
            reason: 'teacher_archived',
          }),
        })))
      }
    }

    if (v2WriteEnabled && replacementTeacherId) {
      await tx.update(assignments).set({
        teacherId: replacementTeacherId,
        updatedAt: archivedAt,
      }).where(eq(assignments.teacherId, teacherId))
      for (const classroomId of transferredClassroomIds) {
        await tx.update(classroomTeacherAssignments).set({ endedAt: archivedAt })
          .where(and(
            eq(classroomTeacherAssignments.classroomId, classroomId),
            eq(classroomTeacherAssignments.teacherId, teacherId),
            isNull(classroomTeacherAssignments.endedAt),
          ))
        await tx.insert(classroomTeacherAssignments).values({
          id: crypto.randomUUID(),
          classroomId,
          teacherId: replacementTeacherId,
          startedAt: archivedAt,
          changeReason: 'teacher_archived_transfer',
          changedBy: auth.session.id,
        })
      }
      await tx.update(classrooms).set({
        teacherId: replacementTeacherId,
        currentTeacherId: replacementTeacherId,
        updatedAt: archivedAt,
      }).where(and(
        eq(classrooms.currentTeacherId, teacherId),
        inArray(classrooms.status, ['planning', 'active', 'closed']),
      ))
    } else {
      await tx.update(assignments).set({ status: 'archived' }).where(eq(assignments.teacherId, teacherId))
      await tx.update(classrooms).set({ status: 'archived' }).where(eq(classrooms.teacherId, teacherId))
    }
    await tx.update(teacherProfiles).set({ codeStatus: 'inactive', updatedAt: archivedAt })
      .where(eq(teacherProfiles.userId, teacherId))
    await tx.update(learningUsers).set({
      status: 'archived',
      passwordVersion: target.passwordVersion + 1,
      archivedAt,
      archivedBy: auth.session.id,
      archiveReason: parsed.data.reason,
    }).where(eq(learningUsers.id, teacherId))
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId: auth.session.id,
      targetUserId: teacherId,
      action: 'teacher_account_archived',
      metadata: JSON.stringify({
        reason: parsed.data.reason,
        replacementTeacherId,
        transferredStudentCount: studentIds.length,
        removedMembershipCount,
        archivedClassroomIds,
        transferredClassroomIds,
      }),
    })
  })
  invalidateLearningSessionCache(teacherId)

  return NextResponse.json({
    archived: true,
    archivedAt,
    transferredStudentCount: studentIds.length,
    archivedClassroomCount: archivedClassroomIds.length,
    transferredClassroomCount: transferredClassroomIds.length,
  })
}
