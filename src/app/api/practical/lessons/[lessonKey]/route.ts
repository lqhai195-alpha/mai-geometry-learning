import { NextResponse } from 'next/server'
import { isPublicPreview } from '@/core/config/appMode'
import { isDbConfigured } from '@/db/client'
import { requireLearningRole } from '@/lib/learningAuth'
import { studentCanAccessAssignment } from '@/modules/classroom/infrastructure/studentAssignmentAccess'
import { getPracticalActivitiesForLesson } from '@/modules/practical-project/domain/activityRegistry'
import { getStudentPracticalLesson } from '@/modules/practical-project/infrastructure/practicalRepository'

export const runtime = 'nodejs'

export async function GET(request: Request, context: { params: Promise<{ lessonKey: string }> }) {
  const { lessonKey } = await context.params
  const assignmentId = new URL(request.url).searchParams.get('assignmentId') || null
  const activities = getPracticalActivitiesForLesson(lessonKey)
  if (activities.length === 0) return NextResponse.json({ error: 'Bài học này chưa có hoạt động thực hành.' }, { status: 404 })

  // Public preview can render the read-only activity guides without a login or database.
  if (isPublicPreview()) {
    return NextResponse.json({
      viewerMode: true,
      activities: activities.map((activity) => ({ ...activity, submission: null })),
    })
  }

  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập để mở phần thực hành.' }, { status: 401 })
  if (auth.session.role !== 'student') {
    return NextResponse.json({
      viewerMode: true,
      activities: activities.map((activity) => ({
        ...activity,
        submission: null,
      })),
    })
  }
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  if (assignmentId && !await studentCanAccessAssignment({ studentId: auth.session.id, assignmentId, lessonKey })) {
    return NextResponse.json({ error: 'Bài giao không thuộc tài khoản học sinh này.' }, { status: 403 })
  }
  return NextResponse.json({
    viewerMode: false,
    activities: await getStudentPracticalLesson({ studentId: auth.session.id, lessonKey, assignmentId }),
  })
}
