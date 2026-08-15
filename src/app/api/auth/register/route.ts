import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db, isDbConfigured } from '@/db/client'
import { learningUsers, studentProfiles, teacherProfiles } from '@/db/schema'
import { findLearningUserByUsername, hashPassword, publicUser, setLearningCookie } from '@/lib/learningAuth'
import { isTeacherCode, normalizeTeacherCode } from '@/lib/studentAccount'
import { isSessionSecurityConfigured } from '@/core/security/sessionConfig'
import { isPublicPreview } from '@/core/config/appMode'
import { consumeRateLimit, requestClientKey } from '@/core/security/rateLimit'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'

export const runtime = 'nodejs'

const schema = z.object({
  name: z.string().min(2).max(80),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,32}$/),
  password: z.string().min(6).max(64),
  passwordConfirmation: z.string().min(6).max(64),
  teacherCode: z.string().min(4).max(8),
}).refine((value) => value.password === value.passwordConfirmation, {
  message: 'Mật khẩu nhập lại chưa trùng khớp.',
  path: ['passwordConfirmation'],
})

export async function POST(request: Request) {
  if (isPublicPreview()) return NextResponse.json({ error: 'Đăng ký tài khoản không khả dụng ở chế độ công khai.' }, { status: 403 })
  if (!isSessionSecurityConfigured()) {
    return NextResponse.json({ error: 'Hệ thống đăng nhập chưa được cấu hình an toàn.' }, { status: 503 })
  }
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    const passwordMismatch = parsed.error.issues.some((issue) => issue.path.includes('passwordConfirmation'))
    return NextResponse.json({ error: passwordMismatch ? 'Mật khẩu nhập lại chưa trùng khớp.' : 'Dữ liệu đăng ký không hợp lệ.' }, { status: 400 })
  }

  const username = parsed.data.username
  const rateLimit = await consumeRateLimit({
    key: `register:${requestClientKey(request)}:${username}`,
    limit: 8,
    windowMs: 60 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Đã có quá nhiều lần đăng ký. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
    )
  }
  const existed = await findLearningUserByUsername(username)
  if (existed) return NextResponse.json({ error: 'Tên đăng nhập này đã tồn tại.' }, { status: 409 })

  const teacherCode = normalizeTeacherCode(parsed.data.teacherCode)
  if (!isTeacherCode(teacherCode)) {
    return NextResponse.json({ error: 'Mã giáo viên không hợp lệ.' }, { status: 400 })
  }
  const [teacher] = await db.select({
    id: learningUsers.id,
    name: learningUsers.name,
    teacherTitle: teacherProfiles.teacherTitle,
  })
    .from(teacherProfiles)
    .innerJoin(learningUsers, eq(learningUsers.id, teacherProfiles.userId))
    .where(and(
      eq(teacherProfiles.teacherCode, teacherCode),
      eq(teacherProfiles.codeStatus, 'active'),
      eq(learningUsers.role, 'teacher'),
      eq(learningUsers.status, 'active'),
    )).limit(1)
  if (!teacher) return NextResponse.json({ error: 'Mã giáo viên không tồn tại hoặc đã ngừng sử dụng.' }, { status: 404 })

  const user = {
    id: crypto.randomUUID(),
    name: parsed.data.name.trim(),
    username,
    email: `${username}@student.local.invalid`,
    passwordHash: hashPassword(parsed.data.password),
    role: 'student',
    status: 'active',
    passwordVersion: 1,
    mustChangePassword: 0,
  }
  await db.transaction(async (tx) => {
    await tx.insert(learningUsers).values(user)
    await tx.insert(studentProfiles).values({
      userId: user.id,
      teacherId: teacher.id,
    })
  })
  const session = await publicUser(user)
  await setLearningCookie(session)
  return NextResponse.json({
    user: session,
    teacher: {
      id: teacher.id,
      name: formatTeacherName(teacher.name, isTeacherTitle(teacher.teacherTitle) ? teacher.teacherTitle : null),
    },
  })
}
