import { NextResponse } from 'next/server'
import { and, desc, eq } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { assessmentSessionDrafts, assessmentSessions, studentSubmissions } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { LEARNING_PATH_GRADES, orderLearningPathLessons } from '@/modules/curriculum/domain/learningPath'
import { legacyCurriculumAdapter } from '@/modules/curriculum/infrastructure/legacyCurriculumAdapter'
import { parseAssessmentSnapshot } from '@/modules/assessment/domain/session'

export const runtime = 'nodejs'

export async function GET() {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới mở không gian tự luyện.' }, { status: auth.status })

  const [activeSessions, attempts] = await Promise.all([
    db.select({
      id: assessmentSessions.id,
      shapeKey: assessmentSessions.shapeKey,
      assessmentUnitKey: assessmentSessions.assessmentUnitKey,
      createdAt: assessmentSessions.createdAt,
      updatedAt: assessmentSessionDrafts.updatedAt,
      answeredCount: assessmentSessionDrafts.answeredCount,
      questionSnapshot: assessmentSessions.questionSnapshot,
    }).from(assessmentSessions)
      .leftJoin(assessmentSessionDrafts, eq(assessmentSessionDrafts.sessionId, assessmentSessions.id))
      .where(and(
        eq(assessmentSessions.studentId, auth.session.id),
        eq(assessmentSessions.source, 'self_practice'),
        eq(assessmentSessions.status, 'active'),
      ))
      .orderBy(desc(assessmentSessions.createdAt))
      .limit(1),
    db.select({
      id: studentSubmissions.id,
      shapeKey: studentSubmissions.shapeKey,
      score: studentSubmissions.score,
      total: studentSubmissions.total,
      createdAt: studentSubmissions.createdAt,
    }).from(studentSubmissions)
      .where(and(
        eq(studentSubmissions.studentId, auth.session.id),
        eq(studentSubmissions.source, 'self_practice'),
      ))
      .orderBy(desc(studentSubmissions.createdAt)),
  ])

  const summaries = orderLearningPathLessons(legacyCurriculumAdapter.listCoreLessons())
  const attemptGroups = new Map<string, typeof attempts>()
  for (const attempt of attempts) {
    const rows = attemptGroups.get(attempt.shapeKey) ?? []
    rows.push(attempt)
    attemptGroups.set(attempt.shapeKey, rows)
  }
  const lessons = summaries.map((lesson) => {
    const lessonAttempts = attemptGroups.get(lesson.key) ?? []
    const latest = lessonAttempts[0] ?? null
    return {
      key: lesson.key,
      title: lesson.title,
      shortTitle: lesson.shortTitle,
      band: lesson.band,
      description: lesson.description,
      practice: {
        attemptCount: lessonAttempts.length,
        latestScore: latest?.score ?? null,
        latestTotal: latest?.total ?? null,
        latestAt: latest?.createdAt ?? null,
        bestScore10: lessonAttempts.length > 0
          ? Math.round(Math.max(...lessonAttempts.map((attempt) => attempt.score / attempt.total * 10)) * 10) / 10
          : null,
      },
    }
  })

  return NextResponse.json({
    grades: LEARNING_PATH_GRADES.map((grade) => ({
      band: grade.band,
      label: grade.label,
      title: grade.title,
      description: grade.description,
    })),
    lessons,
    activeSession: activeSessions[0] ? {
      id: activeSessions[0].id,
      shapeKey: activeSessions[0].shapeKey,
      assessmentUnitKey: activeSessions[0].assessmentUnitKey,
      answeredCount: activeSessions[0].answeredCount ?? 0,
      questionCount: parseAssessmentSnapshot(activeSessions[0].questionSnapshot)?.questions.length ?? 10,
      updatedAt: activeSessions[0].updatedAt ?? activeSessions[0].createdAt,
    } : null,
    recentAttempts: attempts.slice(0, 8),
  })
}
