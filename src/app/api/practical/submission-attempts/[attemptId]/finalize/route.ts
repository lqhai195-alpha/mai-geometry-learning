import { NextResponse } from 'next/server'
import { isDbConfigured } from '@/db/client'
import { requireLearningRole } from '@/lib/learningAuth'
import { finalizePracticalAttempt } from '@/modules/practical-project/application/submissionService'
import { getPracticalMediaStorage } from '@/modules/practical-project/infrastructure/mediaStorageFactory'

export const runtime = 'nodejs'

export async function POST(_request: Request, context: { params: Promise<{ attemptId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới hoàn tất lần nộp.' }, { status: auth.status })
  const { attemptId } = await context.params
  try {
    return NextResponse.json(await finalizePracticalAttempt({ attemptId, studentId: auth.session.id, storage: getPracticalMediaStorage() }))
  } catch (error) {
    if (error instanceof Error && error.message === 'PRACTICAL_ATTEMPT_NOT_FOUND') return NextResponse.json({ error: 'Không tìm thấy lần nộp.' }, { status: 404 })
    if (error instanceof Error && error.message === 'PRACTICAL_UPLOAD_VERIFICATION_FAILED') return NextResponse.json({ error: 'Một tệp chưa tải lên hoàn chỉnh hoặc sai định dạng. Bài cũ vẫn được giữ nguyên.' }, { status: 422 })
    if (error instanceof Error && error.message === 'PRACTICAL_FINALIZE_CONFLICT') return NextResponse.json({ error: 'Lần nộp vừa được thay đổi ở nơi khác.' }, { status: 409 })
    console.error('[practical] finalize failed:', error)
    return NextResponse.json({ error: 'Chưa hoàn tất được lần nộp. Bài cũ vẫn được giữ nguyên.' }, { status: 500 })
  }
}
