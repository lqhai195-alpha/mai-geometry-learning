import { NextResponse } from 'next/server'
import { requireLearningRole } from '@/lib/learningAuth'
import { toPublicQuestions } from '@/modules/assessment/domain/publicQuestion'
import { isCoreLessonKey } from '@/modules/curriculum/domain/lesson'
import { selectPublishedStandardAssessment } from '@/modules/assessment/infrastructure/questionBankRepository'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Vui lòng đăng nhập.' }, { status: auth.status })
  if (auth.session.role !== 'admin' && auth.session.role !== 'teacher') {
    return NextResponse.json({ error: 'Chỉ giáo viên và quản trị viên được xem trước bài luyện tập.' }, { status: 403 })
  }

  const shapeKey = new URL(request.url).searchParams.get('shapeKey') ?? ''
  if (!isCoreLessonKey(shapeKey)) {
    return NextResponse.json({ error: 'Hình khối không hợp lệ.' }, { status: 400 })
  }

  const questions = await selectPublishedStandardAssessment({ shapeKey })
  if (!questions) {
    return NextResponse.json({ error: 'Chủ đề này chưa có đủ 10 câu hỏi đã xuất bản.' }, { status: 422 })
  }

  return NextResponse.json({
    questions,
    publicQuestions: toPublicQuestions(questions),
  })
}
