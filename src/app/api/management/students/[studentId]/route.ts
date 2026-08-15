import { NextResponse } from 'next/server'
import { requireLearningRole } from '@/lib/learningAuth'
import { getManagedStudentDetails } from '@/modules/identity/infrastructure/managementRepository'
import { canAccessManagement } from '@/modules/identity/domain/managementAuthorization'

export const runtime = 'nodejs'
type Context = { params: Promise<{ studentId: string }> }

export async function GET(_request: Request, context: Context) {
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  if (!canAccessManagement(auth.session)) {
    return NextResponse.json({ error: 'Tài khoản này không có quyền xem học sinh.' }, { status: 403 })
  }

  const { studentId } = await context.params
  const details = await getManagedStudentDetails(auth.session, studentId)
  if (details === 'forbidden') return NextResponse.json({ error: 'Học sinh này không thuộc phạm vi quản lý.' }, { status: 403 })
  if (!details) return NextResponse.json({ error: 'Không tìm thấy học sinh.' }, { status: 404 })
  return NextResponse.json({ details })
}
