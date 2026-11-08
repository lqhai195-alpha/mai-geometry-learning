import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, teacherInvites } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'

export const runtime = 'nodejs'
type Context = { params: Promise<{ teacherId: string; inviteId: string }> }

export async function POST(_request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập và đổi mật khẩu tạm trước khi thu hồi mã.' }, { status: auth.status })
  const { teacherId, inviteId } = await context.params
  if (auth.session.role !== 'admin' && !(auth.session.role === 'teacher' && auth.session.id === teacherId)) {
    return NextResponse.json({ error: 'Bạn không có quyền thu hồi mã mời này.' }, { status: 403 })
  }
  const now = Math.floor(Date.now() / 1000)
  const revoked = await db.transaction(async (tx) => {
    const [invite] = await tx.update(teacherInvites).set({ status: 'revoked', revokedAt: now })
      .where(and(
        eq(teacherInvites.id, inviteId), eq(teacherInvites.teacherId, teacherId),
        eq(teacherInvites.status, 'active'),
      )).returning({ id: teacherInvites.id, useCount: teacherInvites.useCount })
    if (!invite) return null
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(), actorId: auth.session.id, targetUserId: teacherId,
      resourceType: 'teacher_invite', resourceId: inviteId, action: 'teacher_invite_revoked',
      metadata: JSON.stringify({ useCount: invite.useCount }),
    })
    return invite
  })
  if (!revoked) return NextResponse.json({ error: 'Mã mời không còn hiệu lực hoặc không thuộc giáo viên này.' }, { status: 409 })
  return NextResponse.json({ revoked: true, inviteId }, { headers: { 'Cache-Control': 'private, no-store' } })
}
