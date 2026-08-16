import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { isManagementV2WriteEnabled } from '@/core/config/managementV2'
import { db, isDbConfigured } from '@/db/client'
import { classrooms, learningUsers, studentProfiles, teacherProfiles } from '@/db/schema'
import { findLearningUserByUsername, hashPassword, publicUser, setLearningCookie } from '@/lib/learningAuth'
import { isTeacherCode, normalizeTeacherCode } from '@/lib/studentAccount'
import { isSessionSecurityConfigured } from '@/core/security/sessionConfig'
import { isPublicPreview } from '@/core/config/appMode'
import { consumeRateLimit, requestClientKey } from '@/core/security/rateLimit'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'
import { assignStudentToClassroomDual, findRegistrationYear } from '@/modules/management/infrastructure/managementV2Repository'
import { ManagementApplicationError } from '@/modules/management/application/errors'

export const runtime = 'nodejs'

const registrationWriteQueues = new Map<string, Promise<void>>()

async function withRegistrationWriteQueue<T>(username: string, action: () => Promise<T>): Promise<T> {
  const previous = registrationWriteQueues.get(username) ?? Promise.resolve()
  let release = () => {}
  const gate = new Promise<void>((resolve) => { release = resolve })
  const queued = previous.catch(() => undefined).then(() => gate)
  registrationWriteQueues.set(username, queued)
  await previous.catch(() => undefined)
  try {
    return await action()
  } finally {
    release()
    if (registrationWriteQueues.get(username) === queued) registrationWriteQueues.delete(username)
  }
}

const schema = z.object({
  name: z.string().min(2).max(80),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,32}$/),
  password: z.string().min(6).max(64),
  passwordConfirmation: z.string().min(6).max(64),
  teacherCode: z.string().min(4).max(8),
  classroomId: z.string().uuid().nullable().optional(),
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

  const v2WriteEnabled = isManagementV2WriteEnabled()
  let selectedClassroomId: string | null = null
  if (v2WriteEnabled) {
    const registrationYear = await findRegistrationYear()
    if (!registrationYear) {
      return NextResponse.json({
        error: 'Hệ thống chưa mở năm học đăng ký.',
        code: 'REGISTRATION_YEAR_NOT_CONFIGURED',
      }, { status: 503 })
    }
    const eligibleClassrooms = await db.select({ id: classrooms.id }).from(classrooms)
      .where(and(
        eq(classrooms.currentTeacherId, teacher.id),
        eq(classrooms.academicYearId, registrationYear.id),
        eq(classrooms.status, 'active'),
        eq(classrooms.enrollmentOpen, 1),
      ))
    const requestedClassroomId = parsed.data.classroomId ?? null
    if (eligibleClassrooms.length > 0 && !requestedClassroomId) {
      return NextResponse.json({
        error: 'Em cần chọn lớp trước khi tạo tài khoản.',
        code: 'CLASSROOM_REQUIRED',
      }, { status: 422 })
    }
    if (requestedClassroomId && !eligibleClassrooms.some((classroom) => classroom.id === requestedClassroomId)) {
      return NextResponse.json({
        error: 'Lớp đã thay đổi hoặc không còn nhận đăng ký.',
        code: 'CLASSROOM_UNAVAILABLE',
      }, { status: 409 })
    }
    selectedClassroomId = requestedClassroomId
  }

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
  try {
    await withRegistrationWriteQueue(username, async () => {
      const duplicate = await findLearningUserByUsername(username)
      if (duplicate) throw new ManagementApplicationError('USERNAME_EXISTS', 409, 'Tên đăng nhập này đã tồn tại.')
      await db.transaction(async (tx) => {
        await tx.insert(learningUsers).values(user)
        await tx.insert(studentProfiles).values({
          userId: user.id,
          teacherId: teacher.id,
        })
        if (v2WriteEnabled && selectedClassroomId) {
          await assignStudentToClassroomDual(tx, {
            classroomId: selectedClassroomId,
            studentId: user.id,
            actorId: null,
            source: 'self_registration',
            now: Math.floor(Date.now() / 1000),
          })
        }
      })
    })
  } catch (error) {
    if (error instanceof ManagementApplicationError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.status })
    }
    const duplicate = await findLearningUserByUsername(username)
    if (duplicate) return NextResponse.json({ error: 'Tên đăng nhập này đã tồn tại.' }, { status: 409 })
    return NextResponse.json({ error: 'Chưa thể tạo tài khoản. Vui lòng thử lại.' }, { status: 500 })
  }
  const session = await publicUser(user)
  await setLearningCookie(session)
  return NextResponse.json({
    user: session,
    teacher: {
      id: teacher.id,
      name: formatTeacherName(teacher.name, isTeacherTitle(teacher.teacherTitle) ? teacher.teacherTitle : null),
    },
    classroomId: selectedClassroomId,
  })
}
