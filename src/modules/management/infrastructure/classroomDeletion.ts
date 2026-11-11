import { and, eq, gt, isNull } from 'drizzle-orm'
import { db } from '@/db/client'
import {
  adminAuditEvents, assessmentSessions, assignments, classroomExams, classroomMemberships,
  classroomReportingSnapshots, classrooms, classroomStudents, classroomTeacherAssignments,
  learningActivityEvents, learningUsers, practicalSubmissions, studentSubmissions, teacherInvites,
} from '@/db/schema'
import { ManagementApplicationError } from '../application/errors'
import { assertClassroomCanClose, snapshotClassroomAtClose } from './classroomClosure'
import { endClassroomMembershipsDual, type ManagementExecutor } from './managementV2Repository'

export async function reviewClassroomDeletion(executor: ManagementExecutor, classroomId: string) {
  const [members, related] = await Promise.all([
    executor.select({ name: learningUsers.name }).from(classroomMemberships)
      .innerJoin(learningUsers, eq(classroomMemberships.studentId, learningUsers.id))
      .where(and(eq(classroomMemberships.classroomId, classroomId), eq(classroomMemberships.status, 'active'))),
    Promise.all([
      executor.select({ id: assignments.id }).from(assignments).where(eq(assignments.classroomId, classroomId)).limit(1),
      executor.select({ id: classroomExams.id }).from(classroomExams).where(eq(classroomExams.classroomId, classroomId)).limit(1),
      executor.select({ id: practicalSubmissions.id }).from(practicalSubmissions).where(eq(practicalSubmissions.classroomIdAtSubmission, classroomId)).limit(1),
      executor.select({ id: assessmentSessions.id }).from(assessmentSessions).where(eq(assessmentSessions.classroomIdAtStart, classroomId)).limit(1),
      executor.select({ id: studentSubmissions.id }).from(studentSubmissions).where(eq(studentSubmissions.classroomIdAtSubmission, classroomId)).limit(1),
      executor.select({ id: learningActivityEvents.id }).from(learningActivityEvents).where(eq(learningActivityEvents.classroomIdAtEvent, classroomId)).limit(1),
      executor.select({ id: classroomReportingSnapshots.id }).from(classroomReportingSnapshots).where(eq(classroomReportingSnapshots.classroomId, classroomId)).limit(1),
      executor.select({ id: teacherInvites.id }).from(teacherInvites).where(and(eq(teacherInvites.classroomId, classroomId), gt(teacherInvites.useCount, 0))).limit(1),
    ]),
  ])
  return {
    mode: related.some((rows) => rows.length > 0) ? 'hide' as const : 'delete' as const,
    studentCount: members.length,
    studentNames: members.slice(0, 8).map((member) => member.name),
  }
}

export async function discardClassroom(input: { classroomId: string; actorId: string; actorRole: string; confirmation?: string; expectedMode: 'hide' | 'delete' }) {
  return db.transaction(async (tx) => {
    const [classroom] = await tx.select().from(classrooms).where(eq(classrooms.id, input.classroomId)).limit(1)
    if (!classroom || classroom.previousStatus === 'discarded' || (input.actorRole === 'teacher' && classroom.currentTeacherId !== input.actorId)) {
      throw new ManagementApplicationError('CLASSROOM_NOT_FOUND', 404, 'Không tìm thấy lớp trong phạm vi quản lý.')
    }
    if (['planning', 'active'].includes(classroom.status) && input.confirmation !== classroom.name) {
      throw new ManagementApplicationError('CONFIRMATION_MISMATCH', 400, 'Tên lớp xác nhận chưa chính xác.')
    }
    const review = await reviewClassroomDeletion(tx, input.classroomId)
    if (review.mode !== input.expectedMode) {
      throw new ManagementApplicationError('CLASSROOM_CHANGED', 409, 'Dữ liệu lớp đã thay đổi. Hãy kiểm tra lại trước khi xóa.')
    }
    const now = Math.floor(Date.now() / 1000)
    if (review.mode === 'delete') {
      await tx.delete(teacherInvites).where(eq(teacherInvites.classroomId, input.classroomId))
      await tx.delete(classroomStudents).where(eq(classroomStudents.classroomId, input.classroomId))
      await tx.delete(classroomMemberships).where(eq(classroomMemberships.classroomId, input.classroomId))
      await tx.delete(classroomTeacherAssignments).where(eq(classroomTeacherAssignments.classroomId, input.classroomId))
      await tx.delete(classrooms).where(eq(classrooms.id, input.classroomId))
    } else {
      if (classroom.status === 'active' || classroom.status === 'planning') {
        await assertClassroomCanClose(tx, input.classroomId, now)
        await snapshotClassroomAtClose(tx, input.classroomId, now)
      }
      await endClassroomMembershipsDual(tx, { classroomId: input.classroomId, reason: 'classroom_closed', endedAt: now })
      await tx.update(classroomTeacherAssignments).set({ endedAt: now })
        .where(and(eq(classroomTeacherAssignments.classroomId, input.classroomId), isNull(classroomTeacherAssignments.endedAt)))
      await tx.update(classrooms).set({
        status: 'archived', previousStatus: 'discarded', enrollmentOpen: 0,
        archivedAt: now, updatedAt: now,
      }).where(eq(classrooms.id, input.classroomId))
    }
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(), actorId: input.actorId,
      resourceType: 'classroom', resourceId: input.classroomId,
      action: 'classroom_discarded',
      metadata: JSON.stringify({ mode: review.mode, studentCount: review.studentCount }),
    })
    return review
  })
}
