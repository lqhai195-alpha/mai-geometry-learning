import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db, isDbConfigured } from '@/db/client'
import { questionEditorialEntries } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { editableQuestionDraftSchema } from '@/modules/assessment/domain/questionEditorial'
import { publishEntry } from '@/modules/assessment/infrastructure/questionEditorialRepository'

export const runtime = 'nodejs'

const updateSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('save'), question: editableQuestionDraftSchema }),
  z.object({ action: z.literal('publish') }),
  z.object({ action: z.literal('reject') }),
])

export async function PATCH(request: Request, context: { params: Promise<{ entryId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Cần đăng nhập.' }, { status: auth.status })
  if (auth.session.role === 'student') return NextResponse.json({ error: 'Không có quyền biên tập.' }, { status: 403 })
  const { entryId } = await context.params
  const parsed = updateSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Yêu cầu không hợp lệ.' }, { status: 400 })
  const [entry] = await db.select().from(questionEditorialEntries).where(eq(questionEditorialEntries.id, entryId)).limit(1)
  if (!entry) return NextResponse.json({ error: 'Không tìm thấy bản nháp.' }, { status: 404 })
  const isAdmin = auth.session.role === 'admin'
  const ownsEntry = entry.authorId === auth.session.id
  if (!isAdmin && !ownsEntry) return NextResponse.json({ error: 'Không có quyền sửa bản này.' }, { status: 403 })

  if (parsed.data.action === 'publish') {
    const result = await publishEntry(entryId, auth.session.id, isAdmin)
    return NextResponse.json(result, { status: 'status' in result ? result.status : 200 })
  }
  if (parsed.data.action === 'reject') {
    if (!isAdmin || entry.state !== 'suggested') return NextResponse.json({ error: 'Chỉ admin được từ chối đề xuất.' }, { status: 403 })
    await db.update(questionEditorialEntries).set({ state: 'rejected', reviewedBy: auth.session.id, updatedAt: Math.floor(Date.now() / 1000) })
      .where(and(eq(questionEditorialEntries.id, entryId), eq(questionEditorialEntries.state, 'suggested')))
    return NextResponse.json({ ok: true })
  }
  if (entry.state !== 'draft' && !(isAdmin && entry.state === 'suggested')) {
    return NextResponse.json({ error: 'Bản đã xử lý không thể sửa.', status: 409 }, { status: 409 })
  }
  const payload = JSON.parse(entry.payloadJson) as { baseRevision: number | null }
  await db.update(questionEditorialEntries).set({
    payloadJson: JSON.stringify({ question: parsed.data.question, baseRevision: payload.baseRevision }),
    updatedAt: Math.floor(Date.now() / 1000),
  }).where(eq(questionEditorialEntries.id, entryId))
  return NextResponse.json({ ok: true })
}
