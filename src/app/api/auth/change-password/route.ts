import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db, isDbConfigured } from '@/db/client'
import { learningUsers } from '@/db/schema'
import { hashPassword, invalidateLearningSessionCache, publicUser, requireLearningRole, setLearningCookie } from '@/lib/learningAuth'

export const runtime = 'nodejs'

const schema = z.object({ password: z.string().min(6).max(64) })

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole(undefined, { allowPasswordChange: true })
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Mật khẩu phải có từ 6 đến 64 ký tự.' }, { status: 400 })

  const [updated] = await db.update(learningUsers).set({
    passwordHash: hashPassword(parsed.data.password),
    passwordVersion: auth.session.passwordVersion + 1,
    mustChangePassword: 0,
    temporaryPasswordExpiresAt: null,
  }).where(eq(learningUsers.id, auth.session.id)).returning()
  if (!updated) return NextResponse.json({ error: 'Không tìm thấy tài khoản.' }, { status: 404 })
  invalidateLearningSessionCache(auth.session.id)
  await setLearningCookie(await publicUser(updated))
  return NextResponse.json({ ok: true })
}
