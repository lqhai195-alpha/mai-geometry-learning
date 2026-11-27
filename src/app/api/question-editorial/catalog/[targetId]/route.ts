import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db, isDbConfigured } from '@/db/client'
import { exerciseBank, questionEditorialEntries, teacherExercises } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { editableFromCatalog, editableFromPersonal } from '@/modules/assessment/infrastructure/questionEditorialRepository'

export const runtime = 'nodejs'

const actionSchema = z.object({ scope: z.enum(['shared', 'personal']), action: z.enum(['archive', 'restore']) })

export async function PATCH(request: Request, context: { params: Promise<{ targetId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Cần đăng nhập.' }, { status: auth.status })
  if (auth.session.role === 'student') return NextResponse.json({ error: 'Không có quyền.' }, { status: 403 })
  const parsed = actionSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Yêu cầu không hợp lệ.' }, { status: 400 })
  const { targetId } = await context.params
  const { scope, action } = parsed.data
  if (scope === 'shared' && auth.session.role !== 'admin') return NextResponse.json({ error: 'Chỉ admin được đổi trạng thái câu chung.' }, { status: 403 })
  const now = Math.floor(Date.now() / 1000)
  const outcome = await db.transaction(async (tx) => {
    if (scope === 'shared') {
      const [row] = await tx.select().from(exerciseBank).where(eq(exerciseBank.id, targetId)).limit(1)
      if (!row) return null
      await tx.update(exerciseBank).set({ status: action === 'archive' ? 'archived' : 'published', editorialRevision: row.editorialRevision + 1, updatedAt: now })
        .where(eq(exerciseBank.id, targetId))
      await tx.insert(questionEditorialEntries).values({
        id: crypto.randomUUID(), scope, targetId, authorId: auth.session.id,
        payloadJson: JSON.stringify({ question: editableFromCatalog(row), previousStatus: row.status }),
        state: action === 'archive' ? 'archived' : 'restored', version: row.editorialRevision + 1,
        reviewedBy: auth.session.id,
      })
    } else {
      const [row] = await tx.select().from(teacherExercises).where(and(eq(teacherExercises.id, targetId), auth.session.role === 'admin' ? undefined : eq(teacherExercises.teacherId, auth.session.id))).limit(1)
      if (!row) return null
      await tx.update(teacherExercises).set({ status: action === 'archive' ? 'archived' : 'published', updatedAt: now }).where(eq(teacherExercises.id, targetId))
      await tx.insert(questionEditorialEntries).values({
        id: crypto.randomUUID(), scope, targetId, authorId: auth.session.id,
        payloadJson: JSON.stringify({ question: editableFromPersonal(row), previousStatus: row.status }),
        state: action === 'archive' ? 'archived' : 'restored', version: now, reviewedBy: auth.session.id,
      })
    }
    return { ok: true }
  })
  return outcome ? NextResponse.json(outcome) : NextResponse.json({ error: 'Không tìm thấy câu hỏi.' }, { status: 404 })
}
