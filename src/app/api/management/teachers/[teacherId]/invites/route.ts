import { and, desc, eq } from 'drizzle-orm'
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
import { requireLearningRole, type LearningSession } from '@/lib/learningAuth'
import { createTeacherInvite } from '@/modules/identity/infrastructure/teacherInvite'

export const runtime = 'nodejs'
type Context = { params: Promise<{ teacherId: string }> }

const schema = z.object({
  classroomId: z.string().uuid().nullable().optional(),
  expiryDays: z.number().int().min(1).max(90).default(30),
  maxUses: z.number().int().min(1).max(500).default(100),
})

async function authorizedTeacher(teacherId: string): Promise<{ ok: true; session: LearningSession } | { ok: false; response: NextResponse }> {
  const auth = await requireLearningRole()
  if (!auth.ok) return { ok: false, response: NextResponse.json({ error: 'Bạn cần đăng nhập và đổi mật khẩu tạm trước khi quản lý mã mời.' }, { status: auth.status }) }
  if (auth.session.role !== 'admin' && !(auth.session.role === 'teacher' && auth.session.id === teacherId)) {
    return { ok: false, response: NextResponse.json({ error: 'Bạn không có quyền quản lý mã mời của giáo viên này.' }, { status: 403 }) }
  }
  return { ok: true, session: auth.session }
}

export async function GET(_request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const { teacherId } = await context.params
  const access = await authorizedTeacher(teacherId)
  if (!access.ok) return access.response
  const now = Math.floor(Date.now() / 1000)
  const invites = await db.select({
    id: teacherInvites.id, scope: teacherInvites.scope, classroomId: teacherInvites.classroomId,
    classroomName: classrooms.name, status: teacherInvites.status,
    maxUses: teacherInvites.maxUses, useCount: teacherInvites.useCount,
    expiresAt: teacherInvites.expiresAt, createdAt: teacherInvites.createdAt,
    revokedAt: teacherInvites.revokedAt,
  }).from(teacherInvites)
    .leftJoin(classrooms, eq(classrooms.id, teacherInvites.classroomId))
    .where(eq(teacherInvites.teacherId, teacherId))
    .orderBy(desc(teacherInvites.createdAt))
  return NextResponse.json({ invites: invites.map((invite) => ({
    ...invite,
    effectiveStatus: invite.status === 'active' && invite.expiresAt <= now ? 'expired' : invite.status,
  })) }, { headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const { teacherId } = await context.params
  const access = await authorizedTeacher(teacherId)
  if (!access.ok) return access.response
  const actor = access.session

  const rateLimit = await consumeRateLimit({
    key: `create-teacher-invite:${actor.id}:${teacherId}`,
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
    createdBy: actor.id,
    classroomId: parsed.data.classroomId,
    maxUses: parsed.data.maxUses,
    expiresAt: now + parsed.data.expiryDays * 24 * 60 * 60,
    now,
  })
  await db.transaction(async (tx) => {
    await tx.insert(teacherInvites).values(invite.record)
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId: actor.id,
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
      id: invite.record.id,
      token: invite.token,
      expiresAt: invite.record.expiresAt,
      maxUses: invite.record.maxUses,
      classroomId: invite.record.classroomId,
    },
  }, { status: 201, headers: { 'Cache-Control': 'private, no-store' } })
}
