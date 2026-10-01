import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { assessmentSessions } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { finalizeExpiredExamSession } from '@/modules/assessment/infrastructure/examSubmission'
import { finalizeExpiredLessonPracticeSession } from '@/modules/assessment/infrastructure/lessonPracticeSubmission'

export const runtime = 'nodejs'

export async function POST(_request: Request, context: { params: Promise<{ sessionId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới kết thúc lượt làm bài.' }, { status: auth.status })
  const { sessionId } = await context.params
  const [session] = await db.select().from(assessmentSessions).where(and(
    eq(assessmentSessions.id, sessionId),
    eq(assessmentSessions.studentId, auth.session.id),
  )).limit(1)
  if (!session) return NextResponse.json({ error: 'Không tìm thấy phiên làm bài.' }, { status: 404 })
  if (session.source !== 'classroom_exam' && session.source !== 'lesson_practice') return NextResponse.json({ error: 'Phiên này không có giới hạn thời gian.' }, { status: 400 })
  const now = Math.floor(Date.now() / 1000)
  if ((session.deadlineAt ?? session.expiresAt) > now) return NextResponse.json({ error: 'Bài làm vẫn còn thời gian.' }, { status: 409 })
  const result = session.source === 'classroom_exam'
    ? await finalizeExpiredExamSession(session, now)
    : await finalizeExpiredLessonPracticeSession(session, now)
  if (!result) return NextResponse.json({ error: 'Không thể kết thúc lượt làm bài.' }, { status: 409 })
  return NextResponse.json({ ok: true, ...result })
}
