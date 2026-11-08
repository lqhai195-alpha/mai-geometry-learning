import { NextResponse } from 'next/server'
import { requireLearningRole } from '@/lib/learningAuth'
import { loadManagementOverviewForActor } from '@/modules/identity/application/managementQueries'

export const runtime = 'nodejs'

export async function GET() {
  try {
    const auth = await requireLearningRole()
    if (!auth.ok) return NextResponse.json({ error: auth.session?.mustChangePassword ? 'Cần đổi mật khẩu tạm trước khi xem dữ liệu quản trị.' : 'Bạn cần đăng nhập.' }, { status: auth.status })
    const result = await loadManagementOverviewForActor(auth.session)
    return result.ok
      ? NextResponse.json({ overview: result.value })
      : NextResponse.json({ error: result.error }, { status: result.status })
  } catch (error) {
    console.error('[management] overview failed:', error)
    return NextResponse.json({ error: 'Không tải được dữ liệu quản lý.' }, { status: 500 })
  }
}
