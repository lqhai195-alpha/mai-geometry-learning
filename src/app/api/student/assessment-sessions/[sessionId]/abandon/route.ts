import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { assessmentSessionDrafts, assessmentSessions } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'

export const runtime = 'nodejs'

export async function POST(_request: Request, context: { params: Promise<{ sessionId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới bỏ lượt tự luyện.' }, { status: auth.status })
  const { sessionId } = await context.params
  const updated = await db.update(assessmentSessions).set({ status: 'abandoned' })
    .where(and(
      eq(assessmentSessions.id, sessionId),
      eq(assessmentSessions.studentId, auth.session.id),
      eq(assessmentSessions.source, 'self_practice'),
      eq(assessmentSessions.status, 'active'),
    )).returning({ id: assessmentSessions.id })
  if (updated.length !== 1) return NextResponse.json({ error: 'Không tìm thấy lượt tự luyện đang làm.' }, { status: 404 })
  await db.delete(assessmentSessionDrafts).where(eq(assessmentSessionDrafts.sessionId, sessionId))
  return NextResponse.json({ ok: true })
}
