import { NextResponse } from 'next/server'
import { isDbConfigured } from '@/db/client'
import { requireLearningRole } from '@/lib/learningAuth'
import { createPracticalAttempt } from '@/modules/practical-project/application/submissionService'
import { practicalApiError, practicalSubmissionRequestSchema } from '@/modules/practical-project/application/http'
import { getPracticalMediaStorage } from '@/modules/practical-project/infrastructure/mediaStorageFactory'
import { findPracticalSubmissionByIdForStudent, practicalContextKey } from '@/modules/practical-project/infrastructure/practicalRepository'

export const runtime = 'nodejs'

export async function POST(request: Request, context: { params: Promise<{ submissionId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới nộp sản phẩm thực hành.' }, { status: auth.status })
  const { submissionId } = await context.params
  const parsed = practicalSubmissionRequestSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Thông tin lần nộp chưa hợp lệ.' }, { status: 400 })
  const submission = await findPracticalSubmissionByIdForStudent(submissionId, auth.session.id)
  if (!submission || submission.activityVersionId !== parsed.data.activityVersionId || submission.contextKey !== practicalContextKey(parsed.data.assignmentId)) return NextResponse.json({ error: 'Không tìm thấy bài thực hành.' }, { status: 404 })
  try {
    const result = await createPracticalAttempt({ ...parsed.data, studentId: auth.session.id, existingSubmissionId: submissionId, storage: getPracticalMediaStorage() })
    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    return practicalApiError(error)
  }
}
