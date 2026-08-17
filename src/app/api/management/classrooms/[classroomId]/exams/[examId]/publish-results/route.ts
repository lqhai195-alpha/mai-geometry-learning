import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, classroomExams, studentSubmissions } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { findManagedClassroom, reconcileClassroomExam } from '@/modules/assessment/infrastructure/examRepository'

export const runtime = 'nodejs'

export async function POST(_request: Request, context: { params: Promise<{ classroomId: string; examId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) return NextResponse.json({ error: 'Tài khoản không có quyền công bố kết quả.' }, { status: auth.ok ? 403 : auth.status })
  const { classroomId, examId } = await context.params
  const classroom = await findManagedClassroom(auth.session, classroomId)
  if (!classroom) return NextResponse.json({ error: 'Không tìm thấy lớp thuộc phạm vi quản lý.' }, { status: 404 })
  const [exam] = await db.select().from(classroomExams).where(and(eq(classroomExams.id, examId), eq(classroomExams.classroomId, classroomId))).limit(1)
  if (!exam) return NextResponse.json({ error: 'Không tìm thấy bài kiểm tra.' }, { status: 404 })
  const now = Math.floor(Date.now() / 1000)
  const status = await reconcileClassroomExam(exam, now)
  if (status !== 'closed' && status !== 'results_published') return NextResponse.json({ error: 'Chỉ công bố kết quả sau khi bài kiểm tra đã đóng.' }, { status: 409 })
  await db.transaction(async (tx) => {
    await tx.update(classroomExams).set({ status: 'results_published', resultsPublishedAt: now, updatedAt: now }).where(eq(classroomExams.id, examId))
    await tx.update(studentSubmissions).set({ resultReleaseState: exam.resultDetailLevel }).where(eq(studentSubmissions.classroomExamId, examId))
    await tx.insert(adminAuditEvents).values({ id: crypto.randomUUID(), actorId: auth.session.id, resourceType: 'classroom_exam', resourceId: examId, action: 'classroom_exam_results_published', metadata: JSON.stringify({ classroomId }) })
  })
  return NextResponse.json({ ok: true })
}
