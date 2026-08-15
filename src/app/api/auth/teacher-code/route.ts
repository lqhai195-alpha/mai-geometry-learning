import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requestClientKey, consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { learningUsers, teacherProfiles } from '@/db/schema'
import { isTeacherCode, normalizeTeacherCode } from '@/lib/studentAccount'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'

export const runtime = 'nodejs'

const schema = z.object({ code: z.string().min(4).max(8) })

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const rateLimit = await consumeRateLimit({
    key: `teacher-code:${requestClientKey(request)}`,
    limit: 40,
    windowMs: 10 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Em đã kiểm tra mã quá nhiều lần. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
    )
  }

  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Mã giáo viên không hợp lệ.' }, { status: 400 })
  const code = normalizeTeacherCode(parsed.data.code)
  if (!isTeacherCode(code)) return NextResponse.json({ error: 'Mã giáo viên không hợp lệ.' }, { status: 400 })

  const [teacher] = await db.select({
    id: learningUsers.id,
    name: learningUsers.name,
    teacherTitle: teacherProfiles.teacherTitle,
  }).from(teacherProfiles)
    .innerJoin(learningUsers, eq(learningUsers.id, teacherProfiles.userId))
    .where(and(
      eq(teacherProfiles.teacherCode, code),
      eq(teacherProfiles.codeStatus, 'active'),
      eq(learningUsers.role, 'teacher'),
      eq(learningUsers.status, 'active'),
    ))
    .limit(1)

  if (!teacher) return NextResponse.json({ error: 'Mã giáo viên không tồn tại hoặc đã ngừng sử dụng.' }, { status: 404 })
  return NextResponse.json({
    teacher: {
      id: teacher.id,
      name: formatTeacherName(teacher.name, isTeacherTitle(teacher.teacherTitle) ? teacher.teacherTitle : null),
    },
  })
}
