import { z } from 'zod'
import type { CoreLesson } from '@/modules/curriculum/domain/lesson'

export const lessonProgressUpdateSchema = z.object({
  lessonKey: z.string().trim().min(1).max(80),
  assignmentId: z.string().uuid().optional().nullable(),
  lessonRevision: z.number().int().positive(),
  currentStepId: z.string().trim().min(1).max(160),
  completedStepIds: z.array(z.string().trim().min(1).max(160)).max(40),
})

export const lessonProgressQuerySchema = z.object({
  lessonKey: z.string().trim().min(1).max(80).optional(),
  assignmentId: z.string().uuid().optional(),
})

export type LessonProgressUpdate = z.infer<typeof lessonProgressUpdateSchema>
export type LessonProgressStatus = 'in_progress' | 'completed'

export interface ValidatedLessonProgress {
  lessonKey: string
  assignmentId: string | null
  lessonRevision: number
  currentStepId: string
  completedStepIds: string[]
  status: LessonProgressStatus
  percent: number
}

export interface LessonProgressDto extends ValidatedLessonProgress {
  id: string
  lastActivityAt: number
  completedAt: number | null
  resumeHref: string
}

export type ProgressValidationResult =
  | { ok: true; value: ValidatedLessonProgress }
  | { ok: false; reason: 'revision_mismatch' | 'unknown_step' | 'invalid_sequence' }

export function lessonProgressContextKey(assignmentId?: string | null): string {
  return assignmentId ? `assignment:${assignmentId}` : 'self'
}

export function lessonResumeHref(input: {
  lessonKey: string
  currentStepId: string
  assignmentId?: string | null
}): string {
  const query = new URLSearchParams({ step: input.currentStepId })
  if (input.assignmentId) query.set('assignment', input.assignmentId)
  return `/learn/${input.lessonKey}?${query.toString()}`
}

const PREVIOUS_COMPATIBLE_LESSON_REVISION = 3

/**
 * Revision 4 only renamed/grouped visible sections; the eight ordered step ids
 * are unchanged. Adapt revision-3 payloads only when they still satisfy the
 * current ordered-step contract. Other revisions must be reloaded explicitly.
 */
export function adaptLessonProgressRevision<T extends LessonProgressUpdate>(
  lesson: CoreLesson,
  input: T,
): (Omit<T, 'lessonRevision'> & { lessonRevision: number }) | null {
  if (input.lessonRevision === lesson.revision) return { ...input }
  if (lesson.revision !== 4 || input.lessonRevision !== PREVIOUS_COMPATIBLE_LESSON_REVISION) return null

  const stepIds = lesson.steps.map((step) => step.id)
  if (input.completedStepIds.some((id, index) => id !== stepIds[index])) return null
  const expectedCurrentStepId = stepIds[input.completedStepIds.length] ?? stepIds.at(-1)
  if (input.currentStepId !== expectedCurrentStepId) return null
  const adapted = { ...input, lessonRevision: lesson.revision }
  return validateLessonProgress(lesson, adapted).ok ? adapted : null
}

export function validateLessonProgress(
  lesson: CoreLesson,
  input: LessonProgressUpdate,
): ProgressValidationResult {
  if (input.lessonRevision !== lesson.revision) {
    return { ok: false, reason: 'revision_mismatch' }
  }

  const stepIds = lesson.steps.map((step) => step.id)
  const knownStepIds = new Set(stepIds)
  const uniqueCompletedIds = new Set(input.completedStepIds)
  if (!knownStepIds.has(input.currentStepId)
    || uniqueCompletedIds.size !== input.completedStepIds.length
    || input.completedStepIds.some((stepId) => !knownStepIds.has(stepId))) {
    return { ok: false, reason: 'unknown_step' }
  }

  // Learners may open and finish sections in any order. Store completion in
  // lesson order so progress remains deterministic across devices and revisions.
  const orderedCompletedIds = stepIds.filter((stepId) => uniqueCompletedIds.has(stepId))
  const allCompleted = input.completedStepIds.length === stepIds.length

  return {
    ok: true,
    value: {
      lessonKey: lesson.key,
      assignmentId: input.assignmentId ?? null,
      lessonRevision: lesson.revision,
      currentStepId: input.currentStepId,
      completedStepIds: orderedCompletedIds,
      status: allCompleted ? 'completed' : 'in_progress',
      percent: Math.round((input.completedStepIds.length / stepIds.length) * 100),
    },
  }
}

export function canAdvanceLessonProgress(input: {
  previousCompletedStepIds: string[]
  nextCompletedStepIds: string[]
  lessonStepIds: string[]
}): boolean {
  const previous = new Set(input.previousCompletedStepIds)
  const next = new Set(input.nextCompletedStepIds)
  if (next.size < previous.size || next.size > previous.size + 1) return false
  return [...previous].every((id) => next.has(id))
    && input.nextCompletedStepIds.every((id) => input.lessonStepIds.includes(id))
    && input.lessonStepIds.filter((id) => next.has(id)).every((id, index) => input.nextCompletedStepIds[index] === id)
}
