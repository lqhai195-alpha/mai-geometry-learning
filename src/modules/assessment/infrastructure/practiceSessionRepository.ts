import { and, desc, eq, inArray, isNull } from 'drizzle-orm'
import { db } from '@/db/client'
import { assessmentSessionDrafts, assessmentSessions } from '@/db/schema'

export async function findActiveSelfPracticeSession(studentId: string) {
  const [session] = await db.select().from(assessmentSessions)
    .where(and(
      eq(assessmentSessions.studentId, studentId),
      eq(assessmentSessions.source, 'self_practice'),
      eq(assessmentSessions.status, 'active'),
    ))
    .orderBy(desc(assessmentSessions.createdAt))
    .limit(1)
  if (!session) return null
  const [draft] = await db.select().from(assessmentSessionDrafts)
    .where(eq(assessmentSessionDrafts.sessionId, session.id))
    .limit(1)
  return { session, draft: draft ?? null }
}

export async function findActiveLessonPracticeSession(studentId: string, shapeKey: string, assignmentId: string | null) {
  const [session] = await db.select().from(assessmentSessions)
    .where(and(
      eq(assessmentSessions.studentId, studentId),
      eq(assessmentSessions.shapeKey, shapeKey),
      eq(assessmentSessions.source, 'lesson_practice'),
      assignmentId ? eq(assessmentSessions.assignmentId, assignmentId) : isNull(assessmentSessions.assignmentId),
      eq(assessmentSessions.status, 'active'),
    ))
    .orderBy(desc(assessmentSessions.createdAt))
    .limit(1)
  if (!session) return null
  const [draft] = await db.select().from(assessmentSessionDrafts)
    .where(eq(assessmentSessionDrafts.sessionId, session.id)).limit(1)
  return { session, draft: draft ?? null }
}

export async function setLessonPracticeDeadline(sessionId: string, deadlineAt: number) {
  const [updated] = await db.update(assessmentSessions).set({ deadlineAt })
    .where(and(
      eq(assessmentSessions.id, sessionId),
      eq(assessmentSessions.status, 'active'),
      isNull(assessmentSessions.deadlineAt),
    )).returning()
  if (updated) return updated
  const [current] = await db.select().from(assessmentSessions)
    .where(eq(assessmentSessions.id, sessionId)).limit(1)
  return current ?? null
}

export async function listRecentSelfPracticeSnapshots(studentId: string, shapeKey: string) {
  return db.select({ questionSnapshot: assessmentSessions.questionSnapshot })
    .from(assessmentSessions)
    .where(and(
      eq(assessmentSessions.studentId, studentId),
      eq(assessmentSessions.shapeKey, shapeKey),
      eq(assessmentSessions.source, 'self_practice'),
      inArray(assessmentSessions.status, ['submitted', 'auto_submitted']),
    ))
    .orderBy(desc(assessmentSessions.createdAt))
    .limit(3)
}

export async function createAssessmentSession(
  session: typeof assessmentSessions.$inferInsert,
  draft: typeof assessmentSessionDrafts.$inferInsert,
) {
  await db.transaction(async (tx) => {
    await tx.insert(assessmentSessions).values(session)
    await tx.insert(assessmentSessionDrafts).values(draft)
  })
}
