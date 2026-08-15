import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db, isDbConfigured } from '@/db/client'
import { studentSubmissions } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'

export const runtime = 'nodejs'

const selfAssessmentSchema = z.object({
  selfAssessment: z.string().trim().min(1).max(120),
})

export async function PATCH(
  request: Request,
  context: { params: Promise<{ submissionId: string }> },
) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới cập nhật tự đánh giá.' }, { status: auth.status })
  const parsed = selfAssessmentSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Nội dung tự đánh giá không hợp lệ.' }, { status: 400 })
  const { submissionId } = await context.params
  const updated = await db.update(studentSubmissions)
    .set({ selfAssessment: parsed.data.selfAssessment })
    .where(and(
      eq(studentSubmissions.id, submissionId),
      eq(studentSubmissions.studentId, auth.session.id),
    ))
    .returning({ id: studentSubmissions.id })
  if (updated.length !== 1) return NextResponse.json({ error: 'Không tìm thấy bài nộp.' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
