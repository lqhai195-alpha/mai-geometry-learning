import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db, isDbConfigured } from '@/db/client'
import { questionEditorialEntries } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { editableQuestionDraftSchema, editableQuestionSchema } from '@/modules/assessment/domain/questionEditorial'
import { editableFromCatalog, editableFromPersonal, listEditorialEntries, loadTarget } from '@/modules/assessment/infrastructure/questionEditorialRepository'

export const runtime = 'nodejs'

const createSchema = z.object({
  scope: z.enum(['shared', 'personal']),
  targetId: z.string().uuid().nullable().optional().or(z.string().min(1).max(120)),
  question: editableQuestionDraftSchema,
  suggested: z.boolean().optional(),
})

export async function GET() {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Cần đăng nhập.' }, { status: auth.status })
  if (auth.session.role === 'student') return NextResponse.json({ error: 'Không có quyền truy cập.' }, { status: 403 })
  const entries = await listEditorialEntries(auth.session.id, auth.session.role === 'admin')
  return NextResponse.json({ entries: entries.map((entry) => ({
    ...entry, payload: JSON.parse(entry.payloadJson), payloadJson: undefined,
  })) })
}

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Cần đăng nhập.' }, { status: auth.status })
  if (auth.session.role === 'student') return NextResponse.json({ error: 'Không có quyền biên tập.' }, { status: 403 })
  const parsed = createSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Câu hỏi không hợp lệ.' }, { status: 400 })
  const { scope, targetId, question, suggested } = parsed.data
  if (suggested) {
    const ready = editableQuestionSchema.safeParse(question)
    if (!ready.success) return NextResponse.json({ error: ready.error.issues[0]?.message ?? 'Câu hỏi chưa hợp lệ.' }, { status: 400 })
  }
  if (scope === 'shared' && auth.session.role !== 'admin' && !suggested) {
    return NextResponse.json({ error: 'Giáo viên chỉ có thể đề xuất sửa câu chung.' }, { status: 403 })
  }
  if (scope === 'shared' && auth.session.role !== 'admin' && !targetId) {
    return NextResponse.json({ error: 'Đề xuất cần chọn câu chung.' }, { status: 400 })
  }
  if (suggested && (scope !== 'shared' || !targetId)) {
    return NextResponse.json({ error: 'Đề xuất cần chọn câu chung.' }, { status: 400 })
  }
  if (scope === 'personal' && auth.session.role === 'admin' && !targetId) {
    return NextResponse.json({ error: 'Admin chỉ tạo câu mới trong kho chung.' }, { status: 400 })
  }
  const target = targetId ? await loadTarget(scope, targetId, auth.session.id, auth.session.role === 'admin') : null
  if (targetId && !target) return NextResponse.json({ error: 'Không tìm thấy câu hỏi hoặc không có quyền.' }, { status: 404 })
  if (target && target.shapeKey !== question.shapeKey) {
    return NextResponse.json({ error: 'Không thể chuyển câu sang hình khối khác.' }, { status: 400 })
  }
  const baseRevision = !target ? null : scope === 'shared' && 'editorialRevision' in target
    ? target.editorialRevision : 'updatedAt' in target ? target.updatedAt : null
  const id = crypto.randomUUID()
  await db.insert(questionEditorialEntries).values({
    id, scope, targetId: targetId ?? null, authorId: auth.session.id,
    payloadJson: JSON.stringify({ question, baseRevision }), state: suggested ? 'suggested' : 'draft',
  })
  return NextResponse.json({ id, state: suggested ? 'suggested' : 'draft' }, { status: 201 })
}
