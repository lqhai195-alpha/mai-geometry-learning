import { NextResponse } from 'next/server'
import { isDbConfigured } from '@/db/client'
import { requireLearningRole } from '@/lib/learningAuth'
import { studentCanAccessAssignment } from '@/modules/classroom/infrastructure/studentAssignmentAccess'
import { createPracticalAttempt } from '@/modules/practical-project/application/submissionService'
import { practicalApiError, practicalSubmissionRequestSchema } from '@/modules/practical-project/application/http'
import { getPracticalActivity } from '@/modules/practical-project/domain/activityRegistry'
import { getPracticalMediaStorage } from '@/modules/practical-project/infrastructure/mediaStorageFactory'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới nộp sản phẩm thực hành.' }, { status: auth.status })
  const parsed = practicalSubmissionRequestSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Thông tin lần nộp chưa hợp lệ.' }, { status: 400 })
  const activity = getPracticalActivity(parsed.data.activityVersionId)
  if (!activity) return NextResponse.json({ error: 'Không tìm thấy hoạt động thực hành.' }, { status: 404 })
  if (parsed.data.assignmentId && !await studentCanAccessAssignment({
    studentId: auth.session.id,
    assignmentId: parsed.data.assignmentId,
    lessonKey: activity.lessonKey,
  })) return NextResponse.json({ error: 'Bài giao không thuộc tài khoản học sinh này.' }, { status: 403 })
  try {
    const result = await createPracticalAttempt({ ...parsed.data, studentId: auth.session.id, storage: getPracticalMediaStorage() })
    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    return practicalApiError(error)
  }
}
