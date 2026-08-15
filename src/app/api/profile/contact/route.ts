import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, learningUsers, studentProfiles, teacherProfiles } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'
import { normalizeVietnamMobileNumber, vietnamMobileContact } from '@/lib/vietnamPhone'

export const runtime = 'nodejs'

const updateSchema = z.object({
  phoneNumber: z.string().trim().min(9).max(24),
})

function contactPayload(name: string, phoneNumber: string | null) {
  return { name, ...vietnamMobileContact(phoneNumber) }
}

export async function GET() {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })

  if (auth.session.role === 'admin') {
    return NextResponse.json({ contact: null })
  }

  if (auth.session.role === 'teacher') {
    const [teacher] = await db.select({
      name: learningUsers.name,
      phoneNumber: learningUsers.phoneNumber,
      teacherTitle: teacherProfiles.teacherTitle,
    }).from(learningUsers)
      .leftJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
      .where(and(eq(learningUsers.id, auth.session.id), eq(learningUsers.role, 'teacher')))
      .limit(1)
    if (!teacher) return NextResponse.json({ error: 'Không tìm thấy tài khoản giáo viên.' }, { status: 404 })

    const title = isTeacherTitle(teacher.teacherTitle) ? teacher.teacherTitle : null
    return NextResponse.json({
      contact: contactPayload(formatTeacherName(teacher.name, title), teacher.phoneNumber),
    })
  }

  const [profile] = await db.select({ teacherId: studentProfiles.teacherId })
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, auth.session.id))
    .limit(1)
  if (!profile) return NextResponse.json({ contact: null })

  const [teacher] = await db.select({
    name: learningUsers.name,
    phoneNumber: learningUsers.phoneNumber,
    teacherTitle: teacherProfiles.teacherTitle,
  }).from(learningUsers)
    .leftJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
    .where(and(
      eq(learningUsers.id, profile.teacherId),
      eq(learningUsers.role, 'teacher'),
      eq(learningUsers.status, 'active'),
    ))
    .limit(1)
  if (!teacher) return NextResponse.json({ contact: null })

  const title = isTeacherTitle(teacher.teacherTitle) ? teacher.teacherTitle : null
  return NextResponse.json({
    contact: contactPayload(formatTeacherName(teacher.name, title), teacher.phoneNumber),
  })
}

export async function PATCH(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('teacher')
  if (!auth.ok || auth.session.role !== 'teacher') {
    return NextResponse.json({ error: 'Chỉ giáo viên được thay đổi số liên hệ của mình.' }, { status: 403 })
  }
  if (auth.session.mustChangePassword) {
    return NextResponse.json({ error: 'Vui lòng đổi mật khẩu tạm trước.' }, { status: 403 })
  }

  const rateLimit = await consumeRateLimit({
    key: `teacher-contact:${auth.session.id}`,
    limit: 20,
    windowMs: 60 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Bạn đã thay đổi thông tin quá nhiều lần. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
    )
  }

  const parsed = updateSchema.safeParse(await request.json().catch(() => null))
  const phoneNumber = parsed.success
    ? normalizeVietnamMobileNumber(parsed.data.phoneNumber)
    : null
  if (!phoneNumber) {
    return NextResponse.json({ error: 'Số liên hệ phải là số di động Việt Nam hợp lệ.' }, { status: 400 })
  }

  const [updated] = await db.update(learningUsers)
    .set({ phoneNumber })
    .where(and(eq(learningUsers.id, auth.session.id), eq(learningUsers.role, 'teacher')))
    .returning({ name: learningUsers.name, phoneNumber: learningUsers.phoneNumber })
  if (!updated) return NextResponse.json({ error: 'Không tìm thấy tài khoản giáo viên.' }, { status: 404 })

  await db.insert(adminAuditEvents).values({
    id: crypto.randomUUID(),
    actorId: auth.session.id,
    targetUserId: auth.session.id,
    action: 'teacher_contact_updated',
    metadata: JSON.stringify({ hasPhoneNumber: true }),
  })

  return NextResponse.json({
    contact: contactPayload(auth.session.name, updated.phoneNumber),
  })
}
