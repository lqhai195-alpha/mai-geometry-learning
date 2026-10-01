import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/db/client'
import {
  classroomExamParticipants,
  classroomExams,
  classroomMemberships,
  classrooms,
  studentSubmissions,
} from '@/db/schema'
import type { LearningSession } from '@/modules/identity/domain/session'
import { classroomExamEffectiveStatus } from '../domain/exam'

export async function findManagedClassroom(session: LearningSession, classroomId: string) {
  const conditions = [eq(classrooms.id, classroomId)]
  if (session.role === 'teacher') conditions.push(eq(classrooms.currentTeacherId, session.id))
  const [classroom] = await db.select().from(classrooms).where(and(...conditions)).limit(1)
  return classroom ?? null
}

export async function reconcileClassroomExam(exam: typeof classroomExams.$inferSelect, now: number) {
  const effectiveStatus = classroomExamEffectiveStatus({ ...exam, now })
  if (effectiveStatus !== exam.status && !['archived', 'cancelled'].includes(exam.status)) {
    const changes: Partial<typeof classroomExams.$inferInsert> = { status: effectiveStatus, updatedAt: now }
    if (effectiveStatus === 'closed') changes.closedAt = exam.closedAt ?? now
    if (effectiveStatus === 'results_published') changes.resultsPublishedAt = exam.resultsPublishedAt ?? now
    await db.update(classroomExams).set(changes).where(eq(classroomExams.id, exam.id))
  }
  if (effectiveStatus === 'open' && !exam.rosterFrozenAt) await freezeExamRoster(exam.id, exam.classroomId, now)
  if (effectiveStatus === 'closed' && exam.resultReleaseMode === 'automatic_after_close') {
    await db.transaction(async (tx) => {
      await tx.update(classroomExams).set({ status: 'results_published', resultsPublishedAt: now, updatedAt: now })
        .where(eq(classroomExams.id, exam.id))
      await tx.update(studentSubmissions).set({ resultReleaseState: exam.resultDetailLevel })
        .where(eq(studentSubmissions.classroomExamId, exam.id))
    })
    return 'results_published' as const
  }
  return effectiveStatus
}

export async function freezeExamRoster(classroomExamId: string, classroomId: string, now: number) {
  const memberships = await db.select({
    id: classroomMemberships.id,
    studentId: classroomMemberships.studentId,
  }).from(classroomMemberships).where(and(
    eq(classroomMemberships.classroomId, classroomId),
    eq(classroomMemberships.status, 'active'),
    eq(classroomMemberships.isPrimary, 1),
  ))
  await db.transaction(async (tx) => {
    for (const membership of memberships) {
      await tx.insert(classroomExamParticipants).values({
        id: crypto.randomUUID(),
        classroomExamId,
        studentId: membership.studentId,
        membershipId: membership.id,
        status: 'eligible',
        addedAt: now,
        updatedAt: now,
      }).onConflictDoNothing()
    }
    await tx.update(classroomExams).set({ rosterFrozenAt: now, updatedAt: now })
      .where(and(eq(classroomExams.id, classroomExamId), isNull(classroomExams.rosterFrozenAt)))
  })
}

export async function sha256(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}
