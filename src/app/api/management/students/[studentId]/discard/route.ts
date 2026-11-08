import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, learningUsers, studentProfiles } from '@/db/schema'
import { invalidateLearningSessionCache, requireLearningRole } from '@/lib/learningAuth'
import { reviewUnusedStudent } from '@/modules/identity/application/accountDeletion'
import { canAccessManagement, canManageStudent } from '@/modules/identity/domain/managementAuthorization'

export const runtime = 'nodejs'
type Context = { params: Promise<{ studentId: string }> }

async function scopedStudent(studentId: string, actor: Parameters<typeof canManageStudent>[0], executor: Pick<typeof db, 'select'> = db) {
  const [student] = await executor.select({ id: learningUsers.id, username: learningUsers.username, status: learningUsers.status, teacherId: studentProfiles.teacherId })
    .from(learningUsers).innerJoin(studentProfiles, eq(studentProfiles.userId, learningUsers.id))
    .where(and(eq(learningUsers.id, studentId), eq(learningUsers.role, 'student'))).limit(1)
  return student && canManageStudent(actor, student.teacherId) ? student : null
}

export async function GET(_request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !canAccessManagement(auth.session)) return NextResponse.json({ error: 'Bạn không có quyền xem tài khoản này.' }, { status: 403 })
  const { studentId } = await context.params
  const student = await scopedStudent(studentId, auth.session)
  if (!student) return NextResponse.json({ error: 'Không tìm thấy học sinh trong phạm vi quản lý.' }, { status: 404 })
  const review = await reviewUnusedStudent(studentId)
  if (student.status !== 'active') review.blockers.unshift('Tài khoản đã lưu trữ; hãy dùng quy trình xử lý tài khoản đã lưu trữ.')
  return NextResponse.json({ review: { canDelete: review.blockers.length === 0, blockers: review.blockers } })
}

export async function DELETE(request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !canAccessManagement(auth.session)) return NextResponse.json({ error: 'Bạn không có quyền xóa tài khoản này.' }, { status: 403 })
  const limit = await consumeRateLimit({ key: `discard-student:${auth.session.id}`, limit: 10, windowMs: 60 * 60 * 1000 })
  if (!limit.allowed) return NextResponse.json({ error: 'Đã thao tác quá nhiều. Vui lòng thử lại sau.' }, { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } })
  const parsed = z.object({ confirmation: z.string().trim().min(1).max(80) }).safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Cần nhập tên đăng nhập để xác nhận.' }, { status: 400 })
  const { studentId } = await context.params
  const result = await db.transaction(async (tx) => {
    const student = await scopedStudent(studentId, auth.session, tx)
    if (!student) return { status: 404 as const }
    if (student.status !== 'active') return { status: 409 as const, review: { canDelete: false, blockers: ['Tài khoản đã lưu trữ; hãy dùng quy trình xử lý tài khoản đã lưu trữ.'] } }
    if (parsed.data.confirmation.toLowerCase() !== student.username.toLowerCase()) return { status: 400 as const }
    const review = await reviewUnusedStudent(studentId, tx)
    if (!review.canDelete) return { status: 409 as const, review }
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(), actorId: auth.session.id, targetUserId: studentId,
      action: 'student_account_discarded', metadata: JSON.stringify({ studentId }),
    })
    await tx.delete(learningUsers).where(and(eq(learningUsers.id, studentId), eq(learningUsers.role, 'student')))
    return { status: 200 as const }
  })
  if (result.status === 404) return NextResponse.json({ error: 'Không tìm thấy học sinh trong phạm vi quản lý.' }, { status: 404 })
  if (result.status === 400) return NextResponse.json({ error: 'Tên đăng nhập xác nhận chưa chính xác.' }, { status: 400 })
  if (result.status === 409) return NextResponse.json({ error: 'Tài khoản đã có dữ liệu cần giữ hoặc đã lưu trữ. Hãy kiểm tra lý do bên dưới.', review: result.review }, { status: 409 })
  invalidateLearningSessionCache(studentId)
  return NextResponse.json({ deleted: true })
}
