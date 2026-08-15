import { NextResponse } from 'next/server'
import { isPublicPreview } from '@/core/config/appMode'
import { getLearningSession } from '@/lib/learningAuth'
import { getPreviewDashboard } from '@/modules/classroom/application/previewDashboard'
import {
  getAdminDashboard,
  getStudentDashboard,
  getTeacherDashboard,
} from '@/modules/classroom/infrastructure/dashboardRepository'

export const runtime = 'nodejs'

export async function GET() {
  if (isPublicPreview()) return NextResponse.json({ dashboard: getPreviewDashboard() })
  const session = await getLearningSession()
  if (!session) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  if (session.role === 'admin') {
    return NextResponse.json({ dashboard: await getAdminDashboard(session) })
  }
  const dashboard = session.role === 'teacher'
    ? await getTeacherDashboard(session)
    : await getStudentDashboard(session)
  return NextResponse.json({ dashboard })
}
