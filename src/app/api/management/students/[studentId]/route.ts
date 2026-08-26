import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import {
  adminAuditEvents,
  assessmentSessions,
  classroomStudents,
  learningUsers,
  objectStorageDeletionOutbox,
  practicalSubmissionAssets,
  practicalSubmissionAttempts,
  practicalSubmissions,
  studentLessonProgress,
  studentProfiles,
  studentSubmissions,
} from '@/db/schema'
import { findLearningUserByUsername, requireLearningRole } from '@/lib/learningAuth'
import { getManagedStudentDetails } from '@/modules/identity/infrastructure/managementRepository'
import { canAccessManagement } from '@/modules/identity/domain/managementAuthorization'
import { canPermanentlyDeleteAccount, permanentDeletionAvailableAt } from '@/modules/identity/domain/accountLifecycle'
import { getPracticalMediaStorage } from '@/modules/practical-project/infrastructure/mediaStorageFactory'
import {
  createObjectDeletionOutboxRows,
  drainObjectStorageDeletionOutbox,
} from '@/modules/practical-project/infrastructure/objectDeletionOutbox'

export const runtime = 'nodejs'
type Context = { params: Promise<{ studentId: string }> }

const updateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,32}$/),
})

const deleteSchema = z.object({ confirmation: z.string().trim().min(1).max(80) })

export async function GET(_request: Request, context: Context) {
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  if (!canAccessManagement(auth.session)) {
    return NextResponse.json({ error: 'Tài khoản này không có quyền xem học sinh.' }, { status: 403 })
  }

  const { studentId } = await context.params
  const details = await getManagedStudentDetails(auth.session, studentId)
  if (details === 'forbidden') return NextResponse.json({ error: 'Học sinh này không thuộc phạm vi quản lý.' }, { status: 403 })
  if (!details) return NextResponse.json({ error: 'Không tìm thấy học sinh.' }, { status: 404 })
  return NextResponse.json({ details })
}

export async function PATCH(request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('admin')
  if (!auth.ok || auth.session.role !== 'admin' || !canAccessManagement(auth.session)) {
    return NextResponse.json({ error: 'Chỉ quản trị viên được sửa tài khoản học sinh.' }, { status: 403 })
  }

  const rateLimit = await consumeRateLimit({
    key: `update-student:${auth.session.id}`,
    limit: 100,
    windowMs: 60 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Đã cập nhật quá nhiều tài khoản. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
    )
  }

  const parsed = updateSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Thông tin học sinh không hợp lệ.' }, { status: 400 })
  const { studentId } = await context.params
  const [target] = await db.select({ id: learningUsers.id }).from(learningUsers)
    .where(and(eq(learningUsers.id, studentId), eq(learningUsers.role, 'student'))).limit(1)
  if (!target) return NextResponse.json({ error: 'Không tìm thấy học sinh.' }, { status: 404 })

  const duplicate = await findLearningUserByUsername(parsed.data.username)
  if (duplicate && duplicate.id !== studentId) {
    return NextResponse.json({ error: 'Tên đăng nhập này đã tồn tại.' }, { status: 409 })
  }
  const normalizedName = parsed.data.name.replace(/\s+/g, ' ')
  await db.transaction(async (tx) => {
    await tx.update(learningUsers).set({
      name: normalizedName,
      username: parsed.data.username,
      email: `${parsed.data.username}@student.local.invalid`,
    }).where(eq(learningUsers.id, studentId))
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId: auth.session.id,
      targetUserId: studentId,
      action: 'student_account_updated',
      metadata: JSON.stringify({ username: parsed.data.username }),
    })
  })

  return NextResponse.json({
    student: {
      id: studentId,
      name: normalizedName,
      username: parsed.data.username,
    },
  })
}

export async function DELETE(request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('admin')
  if (!auth.ok || auth.session.role !== 'admin' || !canAccessManagement(auth.session)) {
    return NextResponse.json({ error: 'Chỉ quản trị viên được xóa vĩnh viễn dữ liệu học sinh.' }, { status: 403 })
  }

  const rateLimit = await consumeRateLimit({
    key: `purge-student:${auth.session.id}`,
    limit: 10,
    windowMs: 60 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: 'Đã thực hiện quá nhiều thao tác xóa. Vui lòng thử lại sau.' },
      { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } },
    )
  }

  const parsed = deleteSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Cần nhập đúng tên đăng nhập để xác nhận.' }, { status: 400 })
  const { studentId } = await context.params
  const [target] = await db.select({
    id: learningUsers.id,
    username: learningUsers.username,
    status: learningUsers.status,
    archivedAt: learningUsers.archivedAt,
  }).from(learningUsers)
    .where(and(eq(learningUsers.id, studentId), eq(learningUsers.role, 'student')))
    .limit(1)
  if (!target) return NextResponse.json({ error: 'Không tìm thấy học sinh.' }, { status: 404 })
  if (target.status !== 'archived') {
    return NextResponse.json({ error: 'Cần lưu trữ tài khoản trước khi xóa vĩnh viễn.' }, { status: 409 })
  }
  if (parsed.data.confirmation.toLowerCase() !== target.username.toLowerCase()) {
    return NextResponse.json({ error: 'Tên đăng nhập xác nhận chưa chính xác.' }, { status: 400 })
  }

  const now = Math.floor(Date.now() / 1000)
  if (!canPermanentlyDeleteAccount(target.archivedAt, now)) {
    return NextResponse.json({
      error: 'Tài khoản vẫn đang trong thời gian có thể khôi phục.',
      availableAt: permanentDeletionAvailableAt(target.archivedAt),
    }, { status: 409 })
  }

  let mediaObjectKeys: string[] = []
  await db.transaction(async (tx) => {
    const mediaAssets = await tx.select({ objectKey: practicalSubmissionAssets.objectKey })
      .from(practicalSubmissionAssets)
      .innerJoin(practicalSubmissionAttempts, eq(practicalSubmissionAssets.attemptId, practicalSubmissionAttempts.id))
      .innerJoin(practicalSubmissions, eq(practicalSubmissionAttempts.submissionId, practicalSubmissions.id))
      .where(eq(practicalSubmissions.studentId, studentId))
    mediaObjectKeys = mediaAssets.map((asset) => asset.objectKey)
    const outboxRows = createObjectDeletionOutboxRows({
      objectKeys: mediaObjectKeys,
      reason: 'student_account_purge',
      subjectId: studentId,
      now,
    })
    if (outboxRows.length > 0) {
      await tx.insert(objectStorageDeletionOutbox).values(outboxRows).onConflictDoNothing()
    }
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId: auth.session.id,
      targetUserId: studentId,
      action: 'student_account_permanently_deleted',
      metadata: JSON.stringify({ studentId, username: target.username }),
    })
    await tx.delete(studentSubmissions).where(eq(studentSubmissions.studentId, studentId))
    await tx.delete(assessmentSessions).where(eq(assessmentSessions.studentId, studentId))
    await tx.delete(studentLessonProgress).where(eq(studentLessonProgress.studentId, studentId))
    await tx.delete(classroomStudents).where(eq(classroomStudents.studentId, studentId))
    await tx.delete(studentProfiles).where(eq(studentProfiles.userId, studentId))
    await tx.delete(learningUsers).where(eq(learningUsers.id, studentId))
  })

  let mediaCleanup: 'not_needed' | 'completed' | 'pending' = mediaObjectKeys.length === 0 ? 'not_needed' : 'pending'
  if (mediaObjectKeys.length > 0) {
    try {
      const cleanup = await drainObjectStorageDeletionOutbox({
        storage: getPracticalMediaStorage(),
        objectKeys: mediaObjectKeys,
        limit: mediaObjectKeys.length,
        now,
      })
      mediaCleanup = cleanup.failed === 0 && cleanup.completed === mediaObjectKeys.length ? 'completed' : 'pending'
    } catch {
      // The durable outbox already committed. A later practical-media request
      // or maintenance worker can retry without losing any object key.
      mediaCleanup = 'pending'
    }
  }

  return NextResponse.json({ deleted: true, mediaCleanup })
}
