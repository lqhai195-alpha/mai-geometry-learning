import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, learningUsers, studentProfiles } from '@/db/schema'
import { hashPassword, invalidateLearningSessionCache, requireLearningRole, type LearningRole } from '@/lib/learningAuth'
import { generateTemporaryPassword } from '@/lib/studentAccount'
import { canAccessManagement, canResetManagedPassword } from '@/modules/identity/domain/managementAuthorization'

export const runtime = 'nodejs'
type Context = { params: Promise<{ userId: string }> }

export async function POST(_request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  if (!canAccessManagement(auth.session)) {
    return NextResponse.json({ error: 'Tài khoản này không có quyền đặt lại mật khẩu.' }, { status: 403 })
  }

  const rateLimit = await consumeRateLimit({
    key: `managed-reset:${auth.session.id}`,
    limit: 20,
    windowMs: 60 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Đã đặt lại mật khẩu quá nhiều lần. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
    )
  }

  const { userId } = await context.params
  const [target] = await db.select().from(learningUsers)
    .where(eq(learningUsers.id, userId)).limit(1)
  if (!target || (target.role !== 'student' && target.role !== 'teacher' && target.role !== 'admin')) {
    return NextResponse.json({ error: 'Không tìm thấy tài khoản.' }, { status: 404 })
  }
  if (target.status !== 'active') {
    return NextResponse.json({ error: 'Cần khôi phục tài khoản trước khi đặt lại mật khẩu.' }, { status: 409 })
  }
  const [studentProfile] = target.role === 'student'
    ? await db.select().from(studentProfiles).where(eq(studentProfiles.userId, target.id)).limit(1)
    : []
  const allowed = canResetManagedPassword(auth.session, {
    role: target.role as LearningRole,
    supervisingTeacherId: studentProfile?.teacherId ?? null,
  })
  if (!allowed) return NextResponse.json({ error: 'Tài khoản này không thuộc phạm vi quản lý.' }, { status: 403 })

  const temporaryPassword = generateTemporaryPassword()
  const expiresAt = Math.floor(Date.now() / 1000) + 24 * 60 * 60
  await db.transaction(async (tx) => {
    await tx.update(learningUsers).set({
      passwordHash: hashPassword(temporaryPassword),
      passwordVersion: target.passwordVersion + 1,
      mustChangePassword: 1,
      temporaryPasswordExpiresAt: expiresAt,
    }).where(eq(learningUsers.id, target.id))
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId: auth.session.id,
      targetUserId: target.id,
      action: `${target.role}_password_reset`,
      metadata: JSON.stringify({ actorRole: auth.session.role, expiresAt }),
    })
  })
  invalidateLearningSessionCache(target.id)

  return NextResponse.json({ temporaryPassword, expiresAt })
}
