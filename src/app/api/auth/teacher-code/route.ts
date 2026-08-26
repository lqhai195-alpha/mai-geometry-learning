import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requestClientKey, consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'
import {
  hashTeacherInviteToken,
  resolveTeacherEnrollmentCredential,
} from '@/modules/identity/infrastructure/teacherInvite'

export const runtime = 'nodejs'

const schema = z.object({ code: z.string().trim().min(4).max(96) })

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  const genericError = { error: 'Mã mời không hợp lệ, đã hết hạn hoặc đã hết lượt sử dụng.' }
  if (!parsed.success) return NextResponse.json(genericError, { status: 404 })
  const rateLimit = await consumeRateLimit({
    key: `teacher-code:${requestClientKey(request)}`,
    limit: 12,
    windowMs: 10 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Em đã kiểm tra mã quá nhiều lần. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
    )
  }

  const credentialLimit = await consumeRateLimit({
    key: `teacher-invite:${hashTeacherInviteToken(parsed.data.code)}`,
    limit: 30,
    windowMs: 60 * 60 * 1000,
  })
  if (!credentialLimit.allowed) return NextResponse.json({ error: 'Vui lòng thử lại sau.' }, { status: 429, headers: { 'Retry-After': String(credentialLimit.retryAfterSeconds) } })
  const credential = await resolveTeacherEnrollmentCredential({ credential: parsed.data.code })
  if (!credential) return NextResponse.json(genericError, { status: 404 })
  return NextResponse.json({
    teacher: {
      id: credential.teacherId,
      name: formatTeacherName(credential.teacherName, isTeacherTitle(credential.teacherTitle) ? credential.teacherTitle : null),
    },
  }, { headers: { 'Cache-Control': 'private, no-store' } })
}
