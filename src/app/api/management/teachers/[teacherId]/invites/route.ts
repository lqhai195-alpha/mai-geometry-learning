import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import {
  adminAuditEvents,
  classrooms,
  learningUsers,
  teacherInvites,
  teacherProfiles,
} from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { createTeacherInvite } from '@/modules/identity/infrastructure/teacherInvite'

export const runtime = 'nodejs'
type Context = { params: Promise<{ teacherId: string }> }

const schema = z.object({
  classroomId: z.string().uuid().nullable().optional(),
  expiryDays: z.number().int().min(1).max(90).default(30),
  maxUses: z.number().int().min(1).max(500).default(100),
})

export async function POST(request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  const { teacherId } = await context.params
  if (auth.session.role !== 'admin' && !(auth.session.role === 'teacher' && auth.session.id === teacherId)) {
    return NextResponse.json({ error: 'Bạn không có quyền tạo mã mời cho giáo viên này.' }, { status: 403 })
  }

  const rateLimit = await consumeRateLimit({
    key: `create-teacher-invite:${auth.session.id}:${teacherId}`,
    limit: 20,
    windowMs: 60 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Đã tạo quá nhiều mã mời. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
    )
  }

  const parsed = schema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: 'Cấu hình mã mời không hợp lệ.' }, { status: 400 })
  const [teacher] = await db.select({ id: learningUsers.id })
    .from(learningUsers)
    .innerJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
    .where(and(
      eq(learningUsers.id, teacherId),
      eq(learningUsers.role, 'teacher'),
      eq(learningUsers.status, 'active'),
      eq(teacherProfiles.codeStatus, 'active'),
    )).limit(1)
  if (!teacher) return NextResponse.json({ error: 'Không tìm thấy giáo viên đang hoạt động.' }, { status: 404 })

  if (parsed.data.classroomId) {
    const [classroom] = await db.select({ id: classrooms.id }).from(classrooms).where(and(
      eq(classrooms.id, parsed.data.classroomId),
      eq(classrooms.currentTeacherId, teacherId),
      eq(classrooms.status, 'active'),
      eq(classrooms.enrollmentOpen, 1),
    )).limit(1)
    if (!classroom) return NextResponse.json({ error: 'Lớp không thuộc phạm vi tuyển sinh của giáo viên.' }, { status: 404 })
  }

  const now = Math.floor(Date.now() / 1000)
  const invite = createTeacherInvite({
    teacherId,
    createdBy: auth.session.id,
    classroomId: parsed.data.classroomId,
    maxUses: parsed.data.maxUses,
    expiresAt: now + parsed.data.expiryDays * 24 * 60 * 60,
    now,
  })
  await db.transaction(async (tx) => {
    await tx.insert(teacherInvites).values(invite.record)
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId: auth.session.id,
      targetUserId: teacherId,
      resourceType: 'teacher_invite',
      resourceId: invite.record.id,
      action: 'teacher_invite_created',
      metadata: JSON.stringify({
        classroomId: invite.record.classroomId,
        scope: invite.record.scope,
        maxUses: invite.record.maxUses,
        expiresAt: invite.record.expiresAt,
      }),
    })
  })

  return NextResponse.json({
    invite: {
      token: invite.token,
      expiresAt: invite.record.expiresAt,
      maxUses: invite.record.maxUses,
      classroomId: invite.record.classroomId,
    },
  }, { status: 201, headers: { 'Cache-Control': 'private, no-store' } })
}
