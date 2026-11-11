import { NextResponse } from 'next/server'
import { isDbConfigured } from '@/db/client'
import { requireLearningRole } from '@/lib/learningAuth'
import { createClassroomExamSchema } from '@/modules/assessment/domain/exam'
import { validateClassroomExamContents } from '@/modules/assessment/domain/examSelection'
import { serializeAssessmentSnapshot } from '@/modules/assessment/domain/session'
import { findManagedClassroom } from '@/modules/assessment/infrastructure/examRepository'
import { createExamPreviewToken } from '@/modules/assessment/infrastructure/examPreview'
import { publishedQuestionCapacity, selectPublishedClassroomAssessment } from '@/modules/assessment/infrastructure/questionBankRepository'

export const runtime = 'nodejs'

export async function POST(request: Request, context: { params: Promise<{ classroomId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) {
    return NextResponse.json({ error: 'Tài khoản không có quyền tạo bài kiểm tra.' }, { status: auth.ok ? 403 : auth.status })
  }
  const { classroomId } = await context.params
  const classroom = await findManagedClassroom(auth.session, classroomId)
  if (!classroom) return NextResponse.json({ error: 'Không tìm thấy lớp thuộc phạm vi quản lý.' }, { status: 404 })
  if (classroom.status !== 'active') return NextResponse.json({ error: 'Chỉ lớp đang hoạt động mới tạo được bài kiểm tra.' }, { status: 409 })
  const parsed = createClassroomExamSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Thông tin bài kiểm tra không hợp lệ.' }, { status: 400 })
  const contents = validateClassroomExamContents(parsed.data, classroom.gradeLevel)
  if ('error' in contents) return NextResponse.json({ error: contents.error }, { status: contents.status })
  const capacity = await publishedQuestionCapacity(contents.shapeKeys, {
    teacherLevel: parsed.data.teacherLevel,
    teacherCategory: parsed.data.teacherCategory,
  })
  if (parsed.data.questionCount > capacity.total) {
    return NextResponse.json({ error: `Loại và dạng đã chọn chỉ có ${capacity.total} câu. Vui lòng giảm số câu hoặc chọn phạm vi rộng hơn.` }, { status: 422 })
  }
  const questions = await selectPublishedClassroomAssessment({
    shapeKeys: contents.shapeKeys,
    questionCount: parsed.data.questionCount,
    teacherLevel: parsed.data.teacherLevel,
    teacherCategory: parsed.data.teacherCategory,
  })
  if (!questions) return NextResponse.json({ error: 'Chưa thể tạo đủ câu hỏi theo loại và dạng đã chọn.' }, { status: 422 })
  const snapshot = serializeAssessmentSnapshot(questions)
  return NextResponse.json({
    questions,
    previewToken: createExamPreviewToken({ creatorId: auth.session.id, classroomId, config: parsed.data, snapshot }),
  })
}
