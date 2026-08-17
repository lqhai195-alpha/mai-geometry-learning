import { NextResponse } from 'next/server'
import { requireLearningRole } from '@/lib/learningAuth'
import { getManagedStudentPracticeHistory } from '@/modules/learning/infrastructure/managementLearningAnalyticsRepository'

export const runtime = 'nodejs'
type Context = { params: Promise<{ studentId: string }> }

export async function GET(_request: Request, context: Context) {
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) {
    return NextResponse.json({ error: 'Tài khoản không có quyền xem lịch sử luyện tập.' }, { status: auth.ok ? 403 : auth.status })
  }

  try {
    const { studentId } = await context.params
    const history = await getManagedStudentPracticeHistory(auth.session, studentId)
    if (history === 'forbidden') return NextResponse.json({ error: 'Học sinh không thuộc phạm vi quản lý.' }, { status: 404 })
    if (!history) return NextResponse.json({ error: 'Không tìm thấy học sinh.' }, { status: 404 })
    return NextResponse.json({ history })
  } catch (error) {
    console.error('[management] student practice history failed:', error)
    return NextResponse.json({ error: 'Chưa tải được lịch sử luyện tập.' }, { status: 500 })
  }
}
