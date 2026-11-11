import { desc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db, isDbConfigured } from '@/db/client'
import {
  classrooms,
  teacherInvites,
} from '@/db/schema'
import { requireLearningRole, type LearningSession } from '@/lib/learningAuth'

export const runtime = 'nodejs'
type Context = { params: Promise<{ teacherId: string }> }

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

export async function POST(_request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const { teacherId } = await context.params
  const access = await authorizedTeacher(teacherId)
  if (!access.ok) return access.response
  return NextResponse.json({ error: 'Mỗi giáo viên đã có mã 4 số cố định; không cần tạo mã mời.' }, { status: 410 })
}
