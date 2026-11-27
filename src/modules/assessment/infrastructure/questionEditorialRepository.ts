import { and, desc, eq, sql } from 'drizzle-orm'
import { db } from '@/db/client'
import { exerciseBank, questionEditorialEntries, teacherExercises } from '@/db/schema'
import { editableQuestionSchema, type EditableQuestion } from '../domain/questionEditorial'

export type EditorialScope = 'shared' | 'personal'

function safeJson<T>(value: string | null): T | null {
  if (!value) return null
  try { return JSON.parse(value) as T } catch { return null }
}

export function editableFromCatalog(row: typeof exerciseBank.$inferSelect): EditableQuestion | null {
  const options = safeJson<string[]>(row.options)
  const answerSpec = safeJson<Record<string, unknown>>(row.answerSpec)
  const answerIndex = options?.indexOf(row.answer) ?? -1
  const parsed = editableQuestionSchema.safeParse({
    shapeKey: row.shapeKey,
    gradeLevel: row.gradeLevel,
    topic: row.topic,
    practiceTopicCode: answerSpec?.practiceTopicCode,
    questionType: row.questionType,
    difficulty: row.difficulty,
    prompt: row.prompt,
    options,
    answerIndex,
    explanation: row.explanation,
    hint: row.hint ?? '',
  })
  return parsed.success ? parsed.data : null
}

export function editableFromPersonal(row: typeof teacherExercises.$inferSelect): EditableQuestion | null {
  const options = safeJson<string[]>(row.options)
  const answerIndex = options?.indexOf(row.answer) ?? -1
  const parsed = editableQuestionSchema.safeParse({
    shapeKey: row.shapeKey,
    gradeLevel: row.gradeLevel ?? (['cube', 'rectangular_prism', 'triangular_prism', 'quadrilateral_prism'].includes(row.shapeKey) ? 7
      : ['triangular_pyramid', 'square_pyramid'].includes(row.shapeKey) ? 8 : 9),
    topic: row.topic,
    practiceTopicCode: row.practiceTopicCode ?? (row.topic === 'recognition' ? 'fundamentals' : row.topic === 'formulas' ? 'formula' : 'real_world'),
    questionType: row.questionType,
    difficulty: row.difficulty,
    prompt: row.prompt,
    options,
    answerIndex,
    explanation: row.explanation ?? 'Lời giải chưa được bổ sung.',
    hint: row.hint ?? '',
  })
  return parsed.success ? parsed.data : null
}

export async function loadTarget(scope: EditorialScope, id: string, actorId: string, isAdmin: boolean) {
  if (scope === 'shared') {
    const [row] = await db.select().from(exerciseBank).where(eq(exerciseBank.id, id)).limit(1)
    return row ?? null
  }
  const [row] = await db.select().from(teacherExercises)
    .where(and(eq(teacherExercises.id, id), isAdmin ? undefined : eq(teacherExercises.teacherId, actorId))).limit(1)
  return row ?? null
}

export async function listEditorialEntries(actorId: string, isAdmin: boolean) {
  return db.select().from(questionEditorialEntries)
    .where(isAdmin ? undefined : eq(questionEditorialEntries.authorId, actorId))
    .orderBy(desc(questionEditorialEntries.createdAt)).limit(120)
}

export async function publishEntry(id: string, actorId: string, isAdmin: boolean) {
  return db.transaction(async (tx) => {
    const [entry] = await tx.select().from(questionEditorialEntries).where(eq(questionEditorialEntries.id, id)).limit(1)
    if (!entry) return { error: 'Không tìm thấy bản nháp.', status: 404 }
    if (entry.state !== 'draft' && entry.state !== 'suggested') return { error: 'Bản này đã được xử lý.', status: 409 }
    if (entry.scope === 'shared' && !isAdmin) return { error: 'Chỉ admin được công bố câu chung.', status: 403 }
    if (entry.scope === 'personal' && !isAdmin && entry.authorId !== actorId) return { error: 'Không có quyền sửa câu này.', status: 403 }
    const saved = safeJson<{ question: EditableQuestion; baseRevision: number | null }>(entry.payloadJson)
    const parsed = editableQuestionSchema.safeParse(saved?.question)
    if (!parsed.success) return { error: 'Câu hỏi chưa hợp lệ.', status: 400 }
    const question = parsed.data
    const now = Math.floor(Date.now() / 1000)
    let targetId = entry.targetId
    let version = 1
    if (entry.scope === 'shared') {
      const current = targetId ? (await tx.select().from(exerciseBank).where(eq(exerciseBank.id, targetId)).limit(1))[0] : null
      if (targetId && !current) return { error: 'Câu gốc không còn tồn tại.', status: 404 }
      if (current && (saved?.baseRevision ?? 0) !== current.editorialRevision) return { error: 'Câu đã có thay đổi mới; hãy tải lại trước khi công bố.', status: 409 }
      version = (current?.editorialRevision ?? 0) + 1
      const answerSpec: Record<string, unknown> = {
        ...(safeJson<Record<string, unknown>>(current?.answerSpec ?? null) ?? {}),
        practiceTopicCode: question.practiceTopicCode,
        kind: question.questionType,
        expected: question.options[question.answerIndex],
        fieldIds: question.questionType === 'choice_blank' ? ['blank-1'] : undefined,
      }
      delete answerSpec.acceptedAnswers
      delete answerSpec.tolerance
      delete answerSpec.unit
      delete answerSpec.verification
      delete answerSpec.optionDiagnostics
      const fields = {
        shapeKey: question.shapeKey, gradeLevel: question.gradeLevel, topic: question.topic,
        questionType: question.questionType, difficulty: question.difficulty,
        prompt: question.prompt, options: JSON.stringify(question.options),
        answer: question.options[question.answerIndex]!, correctOptionId: `option-${question.answerIndex + 1}`,
        explanation: question.explanation, hint: question.hint || null,
        answerSpec: JSON.stringify(answerSpec), editorialRevision: version, status: 'published', updatedAt: now,
      } as const
      if (current) await tx.update(exerciseBank).set(fields).where(eq(exerciseBank.id, current.id))
      else {
        targetId = crypto.randomUUID()
        await tx.insert(exerciseBank).values({
          ...fields, id: targetId, canonicalKey: `admin.${targetId}`,
          sourceKind: 'admin_authored', isAiGenerated: 0, variantFamilyId: `admin.${targetId}`,
        })
      }
    } else {
      const current = targetId ? (await tx.select().from(teacherExercises).where(eq(teacherExercises.id, targetId)).limit(1))[0] : null
      if (targetId && !current) return { error: 'Câu riêng không còn tồn tại.', status: 404 }
      if (current && !isAdmin && current.teacherId !== entry.authorId) return { error: 'Không có quyền sửa câu này.', status: 403 }
      if (current && (saved?.baseRevision ?? 0) !== current.updatedAt) return { error: 'Câu đã có thay đổi mới; hãy tải lại trước khi công bố.', status: 409 }
      const fields = {
        shapeKey: question.shapeKey, gradeLevel: question.gradeLevel, difficulty: question.difficulty,
        practiceTopicCode: question.practiceTopicCode, title: question.prompt.slice(0, 120), questionType: question.questionType,
        prompt: question.prompt, options: JSON.stringify(question.options), answer: question.options[question.answerIndex]!,
        explanation: question.explanation, hint: question.hint || null, topic: question.topic,
        status: 'published', updatedAt: now,
      } as const
      if (current) await tx.update(teacherExercises).set(fields).where(eq(teacherExercises.id, current.id))
      else {
        targetId = crypto.randomUUID()
        await tx.insert(teacherExercises).values({ ...fields, id: targetId, teacherId: entry.authorId })
      }
      version = now
    }
    await tx.update(questionEditorialEntries).set({
      targetId, state: 'published', version, reviewedBy: actorId, updatedAt: now,
    }).where(and(eq(questionEditorialEntries.id, id), sql`${questionEditorialEntries.state} IN ('draft', 'suggested')`))
    return { ok: true, targetId, version }
  })
}
