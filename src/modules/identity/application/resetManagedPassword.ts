import { eq } from 'drizzle-orm'
import { db } from '@/db/client'
import { adminAuditEvents, learningUsers, studentProfiles } from '@/db/schema'
import { invalidateLearningSessionCache } from '@/lib/learningAuth'
import { generateTemporaryPassword } from '@/lib/studentAccount'
import { canResetManagedPassword } from '../domain/managementAuthorization'
import type { LearningRole, LearningSession } from '../domain/session'
import { hashPassword } from '../infrastructure/password'

export type ManagedPasswordResetResult =
  | { ok: true; temporaryPassword: string; expiresAt: number }
  | { ok: false; status: 403 | 404 | 409; error: string }

export async function resetManagedPasswordForActor(
  actor: LearningSession,
  userId: string,
): Promise<ManagedPasswordResetResult> {
  const [target] = await db.select().from(learningUsers)
    .where(eq(learningUsers.id, userId)).limit(1)
  if (!target || (target.role !== 'student' && target.role !== 'teacher' && target.role !== 'admin')) {
    return { ok: false, status: 404, error: 'Không tìm thấy tài khoản.' }
  }
  if (target.status !== 'active') {
    return { ok: false, status: 409, error: 'Cần khôi phục tài khoản trước khi đặt lại mật khẩu.' }
  }
  const [studentProfile] = target.role === 'student'
    ? await db.select().from(studentProfiles).where(eq(studentProfiles.userId, target.id)).limit(1)
    : []
  const allowed = canResetManagedPassword(actor, {
    role: target.role as LearningRole,
    supervisingTeacherId: studentProfile?.teacherId ?? null,
  })
  if (!allowed) return { ok: false, status: 403, error: 'Tài khoản này không thuộc phạm vi quản lý.' }

  const temporaryPassword = generateTemporaryPassword()
  const expiresAt = Math.floor(Date.now() / 1000) + (target.role === 'student' ? 30 : 1) * 24 * 60 * 60
  await db.transaction(async (tx) => {
    await tx.update(learningUsers).set({
      passwordHash: hashPassword(temporaryPassword),
      passwordVersion: target.passwordVersion + 1,
      mustChangePassword: 1,
      temporaryPasswordExpiresAt: expiresAt,
    }).where(eq(learningUsers.id, target.id))
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId: actor.id,
      targetUserId: target.id,
      action: `${target.role}_password_reset`,
      metadata: JSON.stringify({ actorRole: actor.role, expiresAt }),
    })
  })
  invalidateLearningSessionCache(target.id)
  return { ok: true, temporaryPassword, expiresAt }
}
