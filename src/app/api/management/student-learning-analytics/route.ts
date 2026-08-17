import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireLearningRole } from '@/lib/learningAuth'
import { isCoreLessonKey } from '@/modules/curriculum/domain/lesson'
import { getManagedStudentLearningAnalytics } from '@/modules/learning/infrastructure/managementLearningAnalyticsRepository'

export const runtime = 'nodejs'

const classroomFilterSchema = z.union([z.literal('all'), z.literal('unassigned'), z.string().uuid()])

export async function GET(request: Request) {
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) {
    return NextResponse.json({ error: 'Tài khoản không có quyền xem thống kê học tập.' }, { status: auth.ok ? 403 : auth.status })
  }

  const searchParams = new URL(request.url).searchParams
  const view = searchParams.get('view')
  const classroomId = classroomFilterSchema.safeParse(searchParams.get('classroomId') ?? 'all')
  const lessonKey = searchParams.get('lessonKey') ?? undefined
  if ((view !== 'topic' && view !== 'practice') || !classroomId.success) {
    return NextResponse.json({ error: 'Bộ lọc thống kê không hợp lệ.' }, { status: 400 })
  }
  if (view === 'topic' && !lessonKey) {
    return NextResponse.json({ error: 'Chủ đề hình khối không hợp lệ.' }, { status: 400 })
  }
  if (lessonKey && !isCoreLessonKey(lessonKey)) {
    return NextResponse.json({ error: 'Chủ đề hình khối không hợp lệ.' }, { status: 400 })
  }

  try {
    const analytics = await getManagedStudentLearningAnalytics(auth.session, {
      view,
      classroomId: classroomId.data,
      lessonKey,
    })
    if (!analytics) return NextResponse.json({ error: 'Không tìm thấy lớp trong phạm vi quản lý.' }, { status: 404 })
    return NextResponse.json({ analytics })
  } catch (error) {
    console.error('[management] student learning analytics failed:', error)
    return NextResponse.json({ error: 'Chưa tải được thống kê học tập.' }, { status: 500 })
  }
}
