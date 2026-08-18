import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireLearningRole } from '@/lib/learningAuth'
import { canAccessManagement } from '@/modules/identity/domain/managementAuthorization'
import { PracticalDomainError } from '@/modules/practical-project/domain/practicalProject'
import { getPracticalSubmissionAccess, requestPracticalRedo } from '@/modules/practical-project/infrastructure/practicalRepository'

export const runtime = 'nodejs'

const schema = z.object({ expectedAttemptId: z.string().uuid(), reason: z.string().max(1200) })

export async function POST(request: Request, context: { params: Promise<{ submissionId: string }> }) {
  const auth = await requireLearningRole()
  if (!auth.ok || !canAccessManagement(auth.session)) return NextResponse.json({ error: 'Bạn không có quyền yêu cầu làm lại.' }, { status: 403 })
  const { submissionId } = await context.params
  if (!await getPracticalSubmissionAccess(submissionId, auth.session)) return NextResponse.json({ error: 'Không tìm thấy bài thực hành.' }, { status: 404 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Yêu cầu làm lại chưa hợp lệ.' }, { status: 400 })
  try {
    return NextResponse.json({ redo: await requestPracticalRedo({ submissionId, actorId: auth.session.id, ...parsed.data }) })
  } catch (error) {
    if (error instanceof PracticalDomainError) return NextResponse.json({ error: error.message, code: error.code }, { status: 400 })
    if (error instanceof Error && error.message === 'PRACTICAL_REDO_CONFLICT') return NextResponse.json({ error: 'Bài nộp vừa thay đổi. Hãy tải lại trước khi thao tác.', code: 'STALE_ATTEMPT' }, { status: 409 })
    throw error
  }
}
