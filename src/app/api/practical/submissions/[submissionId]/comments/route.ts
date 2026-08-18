import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireLearningRole } from '@/lib/learningAuth'
import { PracticalDomainError } from '@/modules/practical-project/domain/practicalProject'
import { addPracticalComment, getPracticalSubmissionAccess, getPracticalSubmissionDetail } from '@/modules/practical-project/infrastructure/practicalRepository'

export const runtime = 'nodejs'

const schema = z.object({ attemptId: z.string().uuid(), body: z.string().max(1200) })

export async function GET(_request: Request, context: { params: Promise<{ submissionId: string }> }) {
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  const { submissionId } = await context.params
  if (!await getPracticalSubmissionAccess(submissionId, auth.session)) return NextResponse.json({ error: 'Không tìm thấy bài thực hành.' }, { status: 404 })
  return NextResponse.json({ comments: (await getPracticalSubmissionDetail(submissionId)).comments })
}

export async function POST(request: Request, context: { params: Promise<{ submissionId: string }> }) {
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  const { submissionId } = await context.params
  if (!await getPracticalSubmissionAccess(submissionId, auth.session)) return NextResponse.json({ error: 'Không tìm thấy bài thực hành.' }, { status: 404 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Nhận xét không hợp lệ.' }, { status: 400 })
  const detail = await getPracticalSubmissionDetail(submissionId)
  if (!detail.attempts.some((attempt) => attempt.id === parsed.data.attemptId)) return NextResponse.json({ error: 'Không tìm thấy lần nộp.' }, { status: 404 })
  try {
    return NextResponse.json({ comment: await addPracticalComment({ submissionId, attemptId: parsed.data.attemptId, actorId: auth.session.id, body: parsed.data.body }) }, { status: 201 })
  } catch (error) {
    if (error instanceof PracticalDomainError) return NextResponse.json({ error: error.message, code: error.code }, { status: 400 })
    throw error
  }
}
