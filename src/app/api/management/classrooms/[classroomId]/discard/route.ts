import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { classrooms } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { ManagementApplicationError } from '@/modules/management/application/errors'
import { discardClassroom, reviewClassroomDeletion } from '@/modules/management/infrastructure/classroomDeletion'

export const runtime = 'nodejs'
type Context = { params: Promise<{ classroomId: string }> }

async function scopedClassroom(classroomId: string, actor: { id: string; role: string }) {
  const [classroom] = await db.select({ id: classrooms.id, currentTeacherId: classrooms.currentTeacherId, previousStatus: classrooms.previousStatus })
    .from(classrooms).where(eq(classrooms.id, classroomId)).limit(1)
  return classroom && classroom.previousStatus !== 'discarded' && (actor.role === 'admin' || classroom.currentTeacherId === actor.id) ? classroom : null
}

export async function GET(_request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) return NextResponse.json({ error: 'Bạn không có quyền xem lớp.' }, { status: auth.ok ? 403 : auth.status })
  const { classroomId } = await context.params
  if (!await scopedClassroom(classroomId, auth.session)) return NextResponse.json({ error: 'Không tìm thấy lớp.' }, { status: 404 })
  return NextResponse.json({ review: await reviewClassroomDeletion(db, classroomId) })
}

export async function DELETE(request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) return NextResponse.json({ error: 'Bạn không có quyền xóa lớp.' }, { status: auth.ok ? 403 : auth.status })
  const limit = await consumeRateLimit({ key: `discard-classroom:${auth.session.id}`, limit: 10, windowMs: 60 * 60 * 1000 })
  if (!limit.allowed) return NextResponse.json({ error: 'Đã thao tác quá nhiều. Vui lòng thử lại sau.' }, { status: 429 })
  const parsed = z.object({ confirmation: z.string().trim().min(1).optional(), expectedMode: z.enum(['hide', 'delete']) }).safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Thông tin xác nhận chưa hợp lệ.' }, { status: 400 })
  const { classroomId } = await context.params
  try {
    const review = await discardClassroom({ classroomId, actorId: auth.session.id, actorRole: auth.session.role, ...parsed.data })
    return NextResponse.json({ discarded: true, mode: review.mode })
  } catch (error) {
    if (error instanceof ManagementApplicationError) return NextResponse.json({ error: error.message, code: error.code }, { status: error.status })
    throw error
  }
}
