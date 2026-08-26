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

  const expectedCompletedIds = stepIds.slice(0, input.completedStepIds.length)
  const isOrderedPrefix = expectedCompletedIds.every((stepId, index) => input.completedStepIds[index] === stepId)
  const allCompleted = input.completedStepIds.length === stepIds.length
  const expectedCurrentStepId = allCompleted ? stepIds.at(-1) : stepIds[input.completedStepIds.length]
  if (!isOrderedPrefix || !expectedCurrentStepId || input.currentStepId !== expectedCurrentStepId) {
    return { ok: false, reason: 'invalid_sequence' }
  }

  return {
    ok: true,
    value: {
      lessonKey: lesson.key,
      assignmentId: input.assignmentId ?? null,
      lessonRevision: lesson.revision,
      currentStepId: input.currentStepId,
      completedStepIds: [...input.completedStepIds],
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
  const previousCount = input.previousCompletedStepIds.length
  const nextCount = input.nextCompletedStepIds.length
  if (nextCount < previousCount || nextCount > previousCount + 1) return false
  return input.previousCompletedStepIds.every((stepId, index) => input.nextCompletedStepIds[index] === stepId)
    && input.nextCompletedStepIds.every((stepId, index) => input.lessonStepIds[index] === stepId)
}
