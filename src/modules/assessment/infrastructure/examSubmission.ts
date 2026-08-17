import { and, eq, lte } from 'drizzle-orm'
import { db } from '@/db/client'
import {
  assessmentSessionDrafts,
  assessmentSessions,
  classroomExams,
  studentSubmissions,
  type AssessmentSessionRow,
} from '@/db/schema'
import { gradeAssessment } from '../domain/grading'
import { parseAssessmentSnapshot } from '../domain/session'

function parseAnswers(value: string) {
  try {
    const parsed = JSON.parse(value) as unknown
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed as Record<string, string>
      : {}
  } catch {
    return {}
  }
}

export async function finalizeExpiredExamSession(session: AssessmentSessionRow, now: number) {
  if (session.source !== 'classroom_exam' || session.status !== 'active') return { finalized: false as const }
  const [existing] = await db.select().from(studentSubmissions)
    .where(eq(studentSubmissions.assessmentSessionId, session.id)).limit(1)
  if (existing) return { finalized: true as const, submissionId: existing.id, empty: false as const }
  const [draft] = await db.select().from(assessmentSessionDrafts)
    .where(eq(assessmentSessionDrafts.sessionId, session.id)).limit(1)
  const answers = parseAnswers(draft?.answers ?? '{}')
  const empty = Object.keys(answers).length === 0
  const snapshot = parseAssessmentSnapshot(session.questionSnapshot)
  if (!snapshot) throw new Error('EXAM_SNAPSHOT_INVALID')
  const result = gradeAssessment(snapshot.questions, answers)
  const [exam] = session.classroomExamId
    ? await db.select({ status: classroomExams.status, detail: classroomExams.resultDetailLevel })
      .from(classroomExams).where(eq(classroomExams.id, session.classroomExamId)).limit(1)
    : []
  const resultReleaseState = exam?.status === 'results_published' ? exam.detail : 'hidden'
  const submissionId = crypto.randomUUID()
  await db.transaction(async (tx) => {
    const updated = await tx.update(assessmentSessions).set({ status: 'auto_submitted', submittedAt: now })
      .where(and(eq(assessmentSessions.id, session.id), eq(assessmentSessions.status, 'active')))
      .returning({ id: assessmentSessions.id })
    if (updated.length !== 1) return
    await tx.insert(studentSubmissions).values({
      id: submissionId,
      studentId: session.studentId,
      shapeKey: session.shapeKey,
      source: session.source,
      assessmentUnitKey: session.assessmentUnitKey,
      exerciseId: null,
      assignmentId: session.assignmentId,
      definitionVersionId: session.definitionVersionId,
      classroomExamId: session.classroomExamId,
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
      resultReleaseState,
      remediationAttempts: 0,
      parentNotified: 0,
      createdAt: now,
    })
    await tx.delete(assessmentSessionDrafts).where(eq(assessmentSessionDrafts.sessionId, session.id))
  })
  return { finalized: true as const, submissionId, empty }
}

export async function finalizeExpiredExamSessions(input: { now: number; studentId?: string; classroomExamId?: string }) {
  const conditions = [
    eq(assessmentSessions.source, 'classroom_exam'),
    eq(assessmentSessions.status, 'active'),
    lte(assessmentSessions.deadlineAt, input.now),
  ]
  if (input.studentId) conditions.push(eq(assessmentSessions.studentId, input.studentId))
  if (input.classroomExamId) conditions.push(eq(assessmentSessions.classroomExamId, input.classroomExamId))
  const sessions = await db.select().from(assessmentSessions).where(and(...conditions))
  for (const session of sessions) await finalizeExpiredExamSession(session, input.now)
  return sessions.length
}
