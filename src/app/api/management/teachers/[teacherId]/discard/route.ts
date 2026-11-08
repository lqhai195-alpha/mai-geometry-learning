import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, learningUsers } from '@/db/schema'
import { invalidateLearningSessionCache, requireLearningRole } from '@/lib/learningAuth'
import { reviewUnusedTeacher } from '@/modules/identity/application/accountDeletion'
import { canAccessManagement } from '@/modules/identity/domain/managementAuthorization'

export const runtime = 'nodejs'
type Context = { params: Promise<{ teacherId: string }> }

async function findTeacher(teacherId: string, executor: Pick<typeof db, 'select'> = db) {
  const [teacher] = await executor.select({ id: learningUsers.id, username: learningUsers.username, status: learningUsers.status })
    .from(learningUsers).where(and(eq(learningUsers.id, teacherId), eq(learningUsers.role, 'teacher'))).limit(1)
  return teacher ?? null
}

export async function GET(_request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('admin')
  if (!auth.ok || auth.session.role !== 'admin' || !canAccessManagement(auth.session)) return NextResponse.json({ error: 'Chỉ quản trị viên được xem tài khoản giáo viên.' }, { status: 403 })
  const { teacherId } = await context.params
  const teacher = await findTeacher(teacherId)
  if (!teacher) return NextResponse.json({ error: 'Không tìm thấy giáo viên.' }, { status: 404 })
  const review = await reviewUnusedTeacher(teacherId)
  if (teacher.status !== 'active') review.blockers.unshift('Tài khoản đã lưu trữ; hãy dùng quy trình xử lý tài khoản đã lưu trữ.')
  return NextResponse.json({ review: { canDelete: review.blockers.length === 0, blockers: review.blockers } })
}

export async function DELETE(request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('admin')
  if (!auth.ok || auth.session.role !== 'admin' || !canAccessManagement(auth.session)) return NextResponse.json({ error: 'Chỉ quản trị viên được xóa tài khoản giáo viên.' }, { status: 403 })
  const limit = await consumeRateLimit({ key: `discard-teacher:${auth.session.id}`, limit: 10, windowMs: 60 * 60 * 1000 })
  if (!limit.allowed) return NextResponse.json({ error: 'Đã thao tác quá nhiều. Vui lòng thử lại sau.' }, { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } })
  const parsed = z.object({ confirmation: z.string().trim().min(1).max(80) }).safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Cần nhập tên đăng nhập để xác nhận.' }, { status: 400 })
  const { teacherId } = await context.params
  const result = await db.transaction(async (tx) => {
    const teacher = await findTeacher(teacherId, tx)
    if (!teacher) return { status: 404 as const }
    if (teacher.status !== 'active') return { status: 409 as const, review: { canDelete: false, blockers: ['Tài khoản đã lưu trữ; hãy dùng quy trình xử lý tài khoản đã lưu trữ.'] } }
    if (parsed.data.confirmation.toLowerCase() !== teacher.username.toLowerCase()) return { status: 400 as const }
    const review = await reviewUnusedTeacher(teacherId, tx)
    if (!review.canDelete) return { status: 409 as const, review }
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(), actorId: auth.session.id, targetUserId: teacherId,
      action: 'teacher_account_discarded', metadata: JSON.stringify({ teacherId }),
    })
    await tx.delete(learningUsers).where(and(eq(learningUsers.id, teacherId), eq(learningUsers.role, 'teacher')))
    return { status: 200 as const }
  })
  if (result.status === 404) return NextResponse.json({ error: 'Không tìm thấy giáo viên.' }, { status: 404 })
  if (result.status === 400) return NextResponse.json({ error: 'Tên đăng nhập xác nhận chưa chính xác.' }, { status: 400 })
  if (result.status === 409) return NextResponse.json({ error: 'Tài khoản đã có dữ liệu cần giữ hoặc đã lưu trữ. Hãy kiểm tra lý do bên dưới.', review: result.review }, { status: 409 })
  invalidateLearningSessionCache(teacherId)
  return NextResponse.json({ deleted: true })
}
