import { NextResponse } from 'next/server'
import { requireLearningRole } from '@/lib/learningAuth'
import { getManagementOverview } from '@/modules/identity/infrastructure/managementRepository'
import { canAccessManagement } from '@/modules/identity/domain/managementAuthorization'

export const runtime = 'nodejs'

export async function GET() {
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  if (!canAccessManagement(auth.session)) {
    return NextResponse.json({ error: 'Tài khoản này không có quyền quản lý học sinh.' }, { status: 403 })
  }

  try {
    return NextResponse.json({ overview: await getManagementOverview(auth.session) })
  } catch (error) {
    console.error('[management] overview failed:', error)
    return NextResponse.json({ error: 'Không tải được dữ liệu quản lý.' }, { status: 500 })
  }
}
