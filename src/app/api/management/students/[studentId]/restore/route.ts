import { and, eq, ne } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isManagementV2WriteEnabled } from '@/core/config/managementV2'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, learningUsers, studentProfiles, teacherProfiles } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { canAccessManagement, canManageStudent } from '@/modules/identity/domain/managementAuthorization'
import { assignStudentToClassroomDual } from '@/modules/management/infrastructure/managementV2Repository'

export const runtime = 'nodejs'
type Context = { params: Promise<{ studentId: string }> }
const schema = z.object({
  classroomId: z.string().uuid().nullable().optional(),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,32}$/).optional(),
})

export async function POST(request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  if (!canAccessManagement(auth.session)) {
    return NextResponse.json({ error: 'Tài khoản này không có quyền khôi phục học sinh.' }, { status: 403 })
  }
  const parsed = schema.safeParse(await request.json().catch(() => ({})))
  if (!parsed.success) return NextResponse.json({ error: 'Lớp khôi phục không hợp lệ.' }, { status: 400 })

  const rateLimit = await consumeRateLimit({
    key: `restore-student:${auth.session.id}`,
    limit: 60,
    windowMs: 60 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: 'Đã thực hiện quá nhiều thao tác. Vui lòng thử lại sau.' }, {
      status: 429,
      headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) },
    })
  }

  const { studentId } = await context.params
  const [target] = await db.select({
    id: learningUsers.id,
    username: learningUsers.username,
    archivedUsername: learningUsers.archivedUsername,
    status: learningUsers.status,
    teacherId: studentProfiles.teacherId,
  }).from(learningUsers)
    .innerJoin(studentProfiles, eq(studentProfiles.userId, learningUsers.id))
    .where(and(eq(learningUsers.id, studentId), eq(learningUsers.role, 'student')))
    .limit(1)
  if (!target) return NextResponse.json({ error: 'Không tìm thấy học sinh.' }, { status: 404 })
  if (!canManageStudent(auth.session, target.teacherId)) {
    return NextResponse.json({ error: 'Học sinh này không thuộc phạm vi quản lý.' }, { status: 403 })
  }
  if (target.status === 'active') return NextResponse.json({ restored: true, alreadyActive: true })
  if (target.status !== 'archived') {
    return NextResponse.json({ error: 'Trạng thái tài khoản hiện tại không thể khôi phục.' }, { status: 409 })
  }
  const username = parsed.data.username ?? target.archivedUsername ?? target.username
  const [duplicate] = await db.select({ id: learningUsers.id }).from(learningUsers)
    .where(and(eq(learningUsers.username, username), ne(learningUsers.id, studentId))).limit(1)
  if (duplicate) return NextResponse.json({ error: 'Tên đăng nhập đã được dùng lại. Hãy chọn tên khác để khôi phục hồ sơ cũ.', code: 'USERNAME_TAKEN' }, { status: 409 })

  const [teacher] = await db.select({ id: learningUsers.id }).from(learningUsers)
    .innerJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
    .where(and(
      eq(learningUsers.id, target.teacherId),
      eq(learningUsers.role, 'teacher'),
      eq(learningUsers.status, 'active'),
      eq(teacherProfiles.codeStatus, 'active'),
    )).limit(1)
  if (!teacher) {
    return NextResponse.json({ error: 'Cần chuyển học sinh sang một giáo viên đang hoạt động trước khi khôi phục.' }, { status: 409 })
  }

  try {
    await db.transaction(async (tx) => {
      await tx.update(learningUsers).set({
        status: 'active',
        username,
        email: `${username}@student.local.invalid`,
        archivedUsername: null,
        archivedAt: null,
        archivedBy: null,
        archiveReason: null,
      }).where(eq(learningUsers.id, studentId))
      if (isManagementV2WriteEnabled() && parsed.data.classroomId) {
        await assignStudentToClassroomDual(tx, {
          classroomId: parsed.data.classroomId,
          studentId,
          actorId: auth.session.id,
          source: 'restore_assignment',
          now: Math.floor(Date.now() / 1000),
        })
      }
      await tx.insert(adminAuditEvents).values({
        id: crypto.randomUUID(),
        actorId: auth.session.id,
        targetUserId: studentId,
        action: 'student_account_restored',
        metadata: JSON.stringify({ actorRole: auth.session.role, teacherId: target.teacherId, username }),
      })
    })
  } catch (error) {
    if (error instanceof Error && /UNIQUE constraint failed|SQLITE_CONSTRAINT_UNIQUE/.test(error.message)) {
      return NextResponse.json({ error: 'Tên đăng nhập đã được dùng lại. Hãy chọn tên khác để khôi phục hồ sơ cũ.', code: 'USERNAME_TAKEN' }, { status: 409 })
    }
    throw error
  }

  return NextResponse.json({ restored: true, username })
}
