import { NextResponse } from 'next/server'
import { z } from 'zod'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { isDbConfigured } from '@/db/client'
import { requireLearningRole } from '@/lib/learningAuth'
import { canAccessManagement } from '@/modules/identity/domain/managementAuthorization'
import { createManagedTeacherAccount } from '@/modules/identity/application/managedTeacherAccounts'
import { ManagedAccountError } from '@/modules/identity/application/managedAccountError'

export const runtime = 'nodejs'

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,32}$/),
  teacherTitle: z.enum(['thay', 'co']),
  phoneNumber: z.string().trim().min(9).max(24),
})

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('admin')
  if (!auth.ok || auth.session.role !== 'admin' || !canAccessManagement(auth.session)) {
    return NextResponse.json({ error: 'Chỉ quản trị viên được tạo tài khoản giáo viên.' }, { status: 403 })
  }
  const rateLimit = await consumeRateLimit({ key: `create-teacher:${auth.session.id}`, limit: 30, windowMs: 60 * 60 * 1000 })
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: 'Đã tạo quá nhiều tài khoản. Vui lòng thử lại sau.' }, { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } })
  }
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Thông tin giáo viên không hợp lệ.' }, { status: 400 })
  try {
    return NextResponse.json(await createManagedTeacherAccount(auth.session.id, parsed.data), { status: 201 })
  } catch (error) {
    if (error instanceof ManagedAccountError) return NextResponse.json({ error: error.message }, { status: error.status })
    throw error
  }
}
