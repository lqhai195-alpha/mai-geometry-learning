import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, exerciseBank } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'

export const runtime = 'nodejs'

export async function DELETE(_request: Request, context: { params: Promise<{ exerciseId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('admin')
  if (!auth.ok || auth.session.role !== 'admin') {
    return NextResponse.json({ error: 'Chỉ quản trị viên được xoá câu hỏi hệ thống.' }, { status: auth.ok ? 403 : auth.status })
  }
  const { exerciseId } = await context.params
  if (!exerciseId || exerciseId.length > 120) return NextResponse.json({ error: 'Mã câu hỏi không hợp lệ.' }, { status: 400 })
  const [question] = await db.select({
    id: exerciseBank.id,
    canonicalKey: exerciseBank.canonicalKey,
    shapeKey: exerciseBank.shapeKey,
    prompt: exerciseBank.prompt,
    editorialRevision: exerciseBank.editorialRevision,
  }).from(exerciseBank).where(eq(exerciseBank.id, exerciseId)).limit(1)
  if (!question) return NextResponse.json({ error: 'Không tìm thấy câu hỏi.' }, { status: 404 })

  await db.transaction(async (tx) => {
    await tx.update(exerciseBank).set({
      status: 'archived',
      editorialRevision: question.editorialRevision + 1,
      updatedAt: Math.floor(Date.now() / 1000),
    }).where(eq(exerciseBank.id, exerciseId))
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId: auth.session.id,
      resourceType: 'exercise_bank',
      resourceId: question.id,
      action: 'exercise_bank_question_archived',
      metadata: JSON.stringify({
        canonicalKey: question.canonicalKey,
        shapeKey: question.shapeKey,
        prompt: question.prompt,
      }),
    })
  })
  return NextResponse.json({ ok: true, archivedId: question.id })
}
