import { NextResponse } from 'next/server'
import { requireLearningRole } from '@/lib/learningAuth'
import { getDashboardForSession } from '@/modules/classroom/application/dashboardService'

export const runtime = 'nodejs'

export async function GET() {
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: auth.session?.mustChangePassword ? 'Cần đổi mật khẩu tạm trước khi xem trang học.' : 'Bạn cần đăng nhập.' }, { status: auth.status })
  const dashboard = await getDashboardForSession(auth.session)
  if (!dashboard) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  return NextResponse.json({ dashboard })
}
