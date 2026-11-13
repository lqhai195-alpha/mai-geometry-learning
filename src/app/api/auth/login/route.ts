import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isDbConfigured } from '@/db/client'
import { setLearningCookie } from '@/lib/learningAuth'
import { isSessionSecurityConfigured } from '@/core/security/sessionConfig'
import { consumeRateLimit, requestClientKey } from '@/core/security/rateLimit'
import { authenticateLearningUser, hasExpiredTemporaryPassword } from '@/modules/identity/application/loginUser'

export const runtime = 'nodejs'

const schema = z.object({
  identifier: z.string().trim().min(1).max(120),
  password: z.string().min(1),
})

export async function POST(request: Request) {
  if (!isSessionSecurityConfigured()) {
    return NextResponse.json({ error: 'Hệ thống đăng nhập chưa được cấu hình an toàn.' }, { status: 503 })
  }
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Tên đăng nhập hoặc mật khẩu không hợp lệ.' }, { status: 400 })

  const identifier = parsed.data.identifier.toLowerCase()
  const rateLimit = await consumeRateLimit({
    key: `login:${requestClientKey(request)}:${identifier}`,
    limit: 12,
    windowMs: 15 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Đã có quá nhiều lần đăng nhập. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
    )
  }

  const session = await authenticateLearningUser({
    identifier,
    password: parsed.data.password,
  })
  if (!session) {
    const expired = await hasExpiredTemporaryPassword({ identifier, password: parsed.data.password })
    return NextResponse.json({ error: expired ? 'Mật khẩu tạm đã hết hạn. Em hãy nhờ giáo viên đặt lại mật khẩu rồi đăng nhập bằng mật khẩu mới.' : 'Sai tên đăng nhập hoặc mật khẩu.' }, { status: 401 })
  }

  await setLearningCookie(session)
  return NextResponse.json({ user: session })
}
