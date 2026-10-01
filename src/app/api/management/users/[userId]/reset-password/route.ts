import { NextResponse } from 'next/server'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { isDbConfigured } from '@/db/client'
import { requireLearningRole } from '@/lib/learningAuth'
import { canAccessManagement } from '@/modules/identity/domain/managementAuthorization'
import { resetManagedPasswordForActor } from '@/modules/identity/application/resetManagedPassword'

export const runtime = 'nodejs'
type Context = { params: Promise<{ userId: string }> }

export async function POST(_request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  if (!canAccessManagement(auth.session)) {
    return NextResponse.json({ error: 'Tài khoản này không có quyền đặt lại mật khẩu.' }, { status: 403 })
  }

  const rateLimit = await consumeRateLimit({
    key: `managed-reset:${auth.session.id}`,
    limit: 20,
    windowMs: 60 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Đã đặt lại mật khẩu quá nhiều lần. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
    )
  }

  const { userId } = await context.params
  const result = await resetManagedPasswordForActor(auth.session, userId)
  return result.ok
    ? NextResponse.json({ temporaryPassword: result.temporaryPassword, expiresAt: result.expiresAt })
    : NextResponse.json({ error: result.error }, { status: result.status })
}
