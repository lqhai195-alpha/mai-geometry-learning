import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db, isDbConfigured } from '@/db/client'
import { findLearningUserByUsername, publicUser, setLearningCookie, verifyPassword } from '@/lib/learningAuth'
import { isSessionSecurityConfigured } from '@/core/security/sessionConfig'
import { consumeRateLimit, requestClientKey } from '@/core/security/rateLimit'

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

  const user = await findLearningUserByUsername(identifier)
  const now = Math.floor(Date.now() / 1000)
  if (!user
    || user.status !== 'active'
    || (user.temporaryPasswordExpiresAt !== null && user.temporaryPasswordExpiresAt <= now)
    || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return NextResponse.json({ error: 'Sai tên đăng nhập hoặc mật khẩu.' }, { status: 401 })
  }

  const session = await publicUser(user)
  await setLearningCookie(session)
  return NextResponse.json({ user: session })
}
