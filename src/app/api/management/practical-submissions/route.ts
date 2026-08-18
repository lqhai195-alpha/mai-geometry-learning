import { NextResponse } from 'next/server'
import { requireLearningRole } from '@/lib/learningAuth'
import { canAccessManagement } from '@/modules/identity/domain/managementAuthorization'
import { listManagedPracticalSubmissions } from '@/modules/practical-project/infrastructure/practicalRepository'

export const runtime = 'nodejs'

export async function GET() {
  const auth = await requireLearningRole()
  if (!auth.ok || !canAccessManagement(auth.session)) return NextResponse.json({ error: 'Bạn không có quyền xem sản phẩm thực hành.' }, { status: 403 })
  return NextResponse.json({ submissions: await listManagedPracticalSubmissions(auth.session) })
}
