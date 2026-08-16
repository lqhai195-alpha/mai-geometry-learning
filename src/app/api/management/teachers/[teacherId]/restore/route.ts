import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, learningUsers, teacherProfiles } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { canAccessManagement, canManageTeacherLifecycle } from '@/modules/identity/domain/managementAuthorization'

export const runtime = 'nodejs'
type Context = { params: Promise<{ teacherId: string }> }

export async function POST(_request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('admin')
  if (!auth.ok || !canAccessManagement(auth.session) || !canManageTeacherLifecycle(auth.session)) {
    return NextResponse.json({ error: 'Chỉ quản trị viên được khôi phục giáo viên.' }, { status: 403 })
  }

  const rateLimit = await consumeRateLimit({
    key: `restore-teacher:${auth.session.id}`,
    limit: 30,
    windowMs: 60 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: 'Đã thực hiện quá nhiều thao tác. Vui lòng thử lại sau.' }, {
      status: 429,
      headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) },
    })
  }

  const { teacherId } = await context.params
  const [target] = await db.select({
    id: learningUsers.id,
    status: learningUsers.status,
  }).from(learningUsers)
    .innerJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
    .where(and(eq(learningUsers.id, teacherId), eq(learningUsers.role, 'teacher')))
    .limit(1)
  if (!target) return NextResponse.json({ error: 'Không tìm thấy giáo viên.' }, { status: 404 })
  if (target.status === 'active') return NextResponse.json({ restored: true, alreadyActive: true })
  if (target.status !== 'archived') {
    return NextResponse.json({ error: 'Trạng thái tài khoản hiện tại không thể khôi phục.' }, { status: 409 })
  }

  const restoredAt = Math.floor(Date.now() / 1000)
  await db.transaction(async (tx) => {
    await tx.update(learningUsers).set({
      status: 'active',
      archivedAt: null,
      archivedBy: null,
      archiveReason: null,
    }).where(eq(learningUsers.id, teacherId))
    await tx.update(teacherProfiles).set({ codeStatus: 'active', updatedAt: restoredAt })
      .where(eq(teacherProfiles.userId, teacherId))
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId: auth.session.id,
      targetUserId: teacherId,
      action: 'teacher_account_restored',
      metadata: JSON.stringify({ classroomsRemainArchived: true, studentsRemainTransferred: true }),
    })
  })

  return NextResponse.json({ restored: true })
}
