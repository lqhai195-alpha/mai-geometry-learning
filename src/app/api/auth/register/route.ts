import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/db/client'
import { learningUsers } from '@/db/schema'
import { findLearningUserByEmail, hashPassword, publicUser, setLearningCookie } from '@/lib/learningAuth'
import { isSessionSecurityConfigured } from '@/core/security/sessionConfig'
import { isPublicPreview } from '@/core/config/appMode'

export const runtime = 'nodejs'

const schema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().max(120),
  password: z.string().min(6).max(100),
  phoneNumber: z.string().optional(),
  parentEmail: z.string().email(),
})

export async function POST(request: Request) {
  if (isPublicPreview()) return NextResponse.json({ error: 'Không đăng ký tài khoản trong bản xem thử.' }, { status: 403 })
  if (!isSessionSecurityConfigured()) {
    return NextResponse.json({ error: 'Hệ thống đăng nhập chưa được cấu hình an toàn.' }, { status: 503 })
  }
  if (!db) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Dữ liệu đăng ký không hợp lệ.' }, { status: 400 })

  const email = parsed.data.email.toLowerCase()
  const existed = await findLearningUserByEmail(email)
  if (existed) return NextResponse.json({ error: 'Email này đã tồn tại.' }, { status: 409 })

  const user = {
    id: crypto.randomUUID(),
    name: parsed.data.name.trim(),
    email,
    passwordHash: hashPassword(parsed.data.password),
    role: 'student',
    phoneNumber: parsed.data.phoneNumber?.trim() || null,
    parentEmail: parsed.data.parentEmail.trim(),
  }
  await db.insert(learningUsers).values(user)
  const session = publicUser(user)
  await setLearningCookie(session)
  return NextResponse.json({ user: session })
}
