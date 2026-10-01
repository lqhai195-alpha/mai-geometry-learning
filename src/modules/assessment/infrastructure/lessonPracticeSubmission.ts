import { and, eq } from 'drizzle-orm'
import { db } from '@/db/client'
import { assessmentSessionDrafts, assessmentSessions, learningUsers, parentNotificationDeliveries, studentSubmissions, type AssessmentSessionRow } from '@/db/schema'
import { gradeAssessment } from '../domain/grading'
import { parseAssessmentSnapshot } from '../domain/session'
import { createParentNotificationDeliveryRow, processParentNotificationDelivery } from './parentNotificationOutbox'

function parseAnswers(value: string): Record<string, string> {
  try {
    const parsed = JSON.parse(value) as unknown
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, string> : {}
  } catch {
    return {}
  }
}

export async function finalizeExpiredLessonPracticeSession(session: AssessmentSessionRow, now: number) {
  if (session.source !== 'lesson_practice' || (session.deadlineAt ?? session.expiresAt) > now) return null
  const snapshot = parseAssessmentSnapshot(session.questionSnapshot)
  if (!snapshot) throw new Error('LESSON_PRACTICE_SNAPSHOT_INVALID')

  const [existing] = await db.select().from(studentSubmissions)
    .where(eq(studentSubmissions.assessmentSessionId, session.id)).limit(1)
  if (existing) return {
    submissionId: existing.id,
    result: gradeAssessment(snapshot.questions, parseAnswers(existing.answers)),
    answers: parseAnswers(existing.answers),
  }
  if (session.status !== 'active') return null

  const [draft] = await db.select().from(assessmentSessionDrafts)
    .where(eq(assessmentSessionDrafts.sessionId, session.id)).limit(1)
  const answers = parseAnswers(draft?.answers ?? '{}')
  const result = gradeAssessment(snapshot.questions, answers)
  const submissionId = crypto.randomUUID()
  const [student] = await db.select({ parentEmail: learningUsers.parentEmail, phoneNumber: learningUsers.phoneNumber })
    .from(learningUsers).where(eq(learningUsers.id, session.studentId)).limit(1)
  const notificationDelivery = createParentNotificationDeliveryRow({
    submissionId, parentEmail: student?.parentEmail, phoneNumber: student?.phoneNumber, now,
  })
  const saved = await db.transaction(async (tx) => {
    const updated = await tx.update(assessmentSessions)
      .set({ status: 'auto_submitted', submittedAt: now })
      .where(and(eq(assessmentSessions.id, session.id), eq(assessmentSessions.status, 'active')))
      .returning({ id: assessmentSessions.id })
    if (updated.length !== 1) return false
    await tx.insert(studentSubmissions).values({
      id: submissionId,
      studentId: session.studentId,
      shapeKey: session.shapeKey,
      source: session.source,
      assessmentUnitKey: session.assessmentUnitKey,
      exerciseId: session.exerciseId,
      assignmentId: session.assignmentId,
      definitionVersionId: session.definitionVersionId,
      classroomExamId: null,
      assessmentSessionId: session.id,
      teacherIdAtSubmission: session.teacherIdAtStart,
      classroomIdAtSubmission: session.classroomIdAtStart,
      academicYearIdAtSubmission: session.academicYearIdAtStart,
      attributionSource: session.attributionSource,
      score: result.score,
      total: result.total,
      weakTopics: JSON.stringify(result.weakTopics),
      answers: JSON.stringify(answers),
      selfAssessment: null,
      submissionReason: 'timeout',
      resultReleaseState: 'full_review',
      remediationAttempts: 0,
      parentNotified: 0,
      createdAt: now,
    })
    await tx.insert(parentNotificationDeliveries).values(notificationDelivery)
    await tx.delete(assessmentSessionDrafts).where(eq(assessmentSessionDrafts.sessionId, session.id))
    return true
  })
  if (saved) {
    if (notificationDelivery.status === 'queued') {
      try {
        await processParentNotificationDelivery({ deliveryId: notificationDelivery.id, now })
      } catch {
        console.error('[notification] timed practice delivery remains queued for retry')
      }
    }
    return { submissionId, result, answers }
  }
  const [winner] = await db.select().from(studentSubmissions)
    .where(eq(studentSubmissions.assessmentSessionId, session.id)).limit(1)
  return winner ? {
    submissionId: winner.id,
    result: gradeAssessment(snapshot.questions, parseAnswers(winner.answers)),
    answers: parseAnswers(winner.answers),
  } : null
}
