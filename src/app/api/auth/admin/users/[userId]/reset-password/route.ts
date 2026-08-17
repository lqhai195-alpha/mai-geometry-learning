import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, learningUsers } from '@/db/schema'
import { hashPassword, invalidateLearningSessionCache, requireLearningRole } from '@/lib/learningAuth'
import { generateTemporaryPassword } from '@/lib/studentAccount'

export const runtime = 'nodejs'

export async function POST(_request: Request, context: { params: Promise<{ userId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('admin')
  if (!auth.ok || auth.session.role !== 'admin') {
    return NextResponse.json({ error: 'Chỉ admin được đặt lại mật khẩu.' }, { status: 403 })
  }

  const { userId } = await context.params
  const [student] = await db.select().from(learningUsers)
    .where(eq(learningUsers.id, userId)).limit(1)
  if (!student || student.role !== 'student') {
    return NextResponse.json({ error: 'Không tìm thấy tài khoản học sinh.' }, { status: 404 })
  }

  const temporaryPassword = generateTemporaryPassword()
  const expiresAt = Math.floor(Date.now() / 1000) + 24 * 60 * 60
  await db.transaction(async (tx) => {
    await tx.update(learningUsers).set({
      passwordHash: hashPassword(temporaryPassword),
      passwordVersion: student.passwordVersion + 1,
      mustChangePassword: 1,
      temporaryPasswordExpiresAt: expiresAt,
    }).where(eq(learningUsers.id, student.id))
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId: auth.session.id,
      targetUserId: student.id,
      action: 'student_password_reset',
      metadata: JSON.stringify({ expiresAt }),
    })
  })
  invalidateLearningSessionCache(student.id)

  return NextResponse.json({ temporaryPassword, expiresAt })
}
