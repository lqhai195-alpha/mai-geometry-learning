import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { assessmentSessionDrafts, assessmentSessions } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import {
  assessmentDraftSchema,
  getAssessmentSessionAccess,
  parseAssessmentSnapshot,
} from '@/modules/assessment/domain/session'
import { assessmentSessionDto } from '@/modules/assessment/infrastructure/sessionDto'

export const runtime = 'nodejs'

async function ownedSession(sessionId: string, studentId: string) {
  const [session] = await db.select().from(assessmentSessions)
    .where(and(eq(assessmentSessions.id, sessionId), eq(assessmentSessions.studentId, studentId)))
    .limit(1)
  return session ?? null
}

export async function GET(_request: Request, context: { params: Promise<{ sessionId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới xem phiên làm bài.' }, { status: auth.status })
  const { sessionId } = await context.params
  const session = await ownedSession(sessionId, auth.session.id)
  if (!session) return NextResponse.json({ error: 'Không tìm thấy phiên làm bài.' }, { status: 404 })
  const [draft] = await db.select().from(assessmentSessionDrafts)
    .where(eq(assessmentSessionDrafts.sessionId, session.id)).limit(1)
  const dto = assessmentSessionDto(session, draft)
  if (!dto) return NextResponse.json({ error: 'Dữ liệu phiên làm bài bị lỗi.' }, { status: 500 })
  return NextResponse.json({ session: dto, serverNow: Math.floor(Date.now() / 1000) })
}

export async function PUT(request: Request, context: { params: Promise<{ sessionId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới lưu bài đang làm.' }, { status: auth.status })
  const parsed = assessmentDraftSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Bản lưu bài làm không hợp lệ.' }, { status: 400 })
  const { sessionId } = await context.params
  const session = await ownedSession(sessionId, auth.session.id)
  if (!session) return NextResponse.json({ error: 'Không tìm thấy phiên làm bài.' }, { status: 404 })
  const access = getAssessmentSessionAccess({
    ownerStudentId: session.studentId,
    requestingStudentId: auth.session.id,
    source: session.source,
    status: session.status,
    expiresAt: session.expiresAt,
    deadlineAt: session.deadlineAt,
    now: Math.floor(Date.now() / 1000),
  })
  if (access === 'expired') return NextResponse.json({ error: 'Phiên làm bài đã hết giờ.' }, { status: 410 })
  if (access !== 'active') return NextResponse.json({ error: 'Phiên làm bài không còn nhận thay đổi.' }, { status: 409 })

  const snapshot = parseAssessmentSnapshot(session.questionSnapshot)
  if (!snapshot) return NextResponse.json({ error: 'Dữ liệu phiên làm bài bị lỗi.' }, { status: 500 })
  const questionIds = new Set(snapshot.questions.map((question) => question.id))
  if (Object.keys(parsed.data.answers).some((questionId) => !questionIds.has(questionId))) {
    return NextResponse.json({ error: 'Bài làm chứa câu hỏi không thuộc phiên này.' }, { status: 400 })
  }
  const answeredCount = Object.values(parsed.data.answers).filter((answer) => {
    if (typeof answer === 'string') return answer.trim().length > 0
    return Object.values(answer).some((value) => value.trim().length > 0)
  }).length
  const now = Math.floor(Date.now() / 1000)
  const [existing] = await db.select().from(assessmentSessionDrafts)
    .where(eq(assessmentSessionDrafts.sessionId, session.id)).limit(1)

  if (!existing) {
    if (parsed.data.revision !== 0) return NextResponse.json({ error: 'Bản lưu đã thay đổi ở thiết bị khác.', revision: 0 }, { status: 409 })
    await db.insert(assessmentSessionDrafts).values({
      sessionId: session.id,
      answers: JSON.stringify(parsed.data.answers),
      currentQuestionId: parsed.data.currentQuestionId ?? null,
      answeredCount,
      revision: 1,
      updatedAt: now,
    })
    return NextResponse.json({ ok: true, revision: 1, updatedAt: now })
  }

  const updated = await db.update(assessmentSessionDrafts).set({
    answers: JSON.stringify(parsed.data.answers),
    currentQuestionId: parsed.data.currentQuestionId ?? null,
    answeredCount,
    revision: existing.revision + 1,
    updatedAt: now,
  }).where(and(
    eq(assessmentSessionDrafts.sessionId, session.id),
    eq(assessmentSessionDrafts.revision, parsed.data.revision),
  )).returning({ revision: assessmentSessionDrafts.revision })
  if (updated.length !== 1) {
    const [latest] = await db.select({ revision: assessmentSessionDrafts.revision })
      .from(assessmentSessionDrafts).where(eq(assessmentSessionDrafts.sessionId, session.id)).limit(1)
    return NextResponse.json({ error: 'Bản lưu đã thay đổi ở thiết bị khác.', revision: latest?.revision ?? existing.revision }, { status: 409 })
  }
  return NextResponse.json({ ok: true, revision: updated[0]!.revision, updatedAt: now })
}
