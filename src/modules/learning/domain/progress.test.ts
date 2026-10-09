import { describe, expect, it } from 'vitest'
import { legacyCurriculumAdapter } from '@/modules/curriculum/infrastructure/legacyCurriculumAdapter'
import {
  adaptLessonProgressRevision,
  canAdvanceLessonProgress,
  lessonProgressContextKey,
  lessonResumeHref,
  validateLessonProgress,
} from './progress'

const lesson = legacyCurriculumAdapter.getCoreLesson('cube')!

describe('lesson progress contract', () => {
  it('accepts completed steps in lesson order and preserves the current step', () => {
    const completedStepIds = lesson.steps.slice(0, 2).map((step) => step.id)
    const result = validateLessonProgress(lesson, {
      lessonKey: lesson.key,
      lessonRevision: lesson.revision,
      currentStepId: lesson.steps[2]!.id,
      completedStepIds,
      assignmentId: null,
    })

    expect(result).toEqual({
      ok: true,
      value: expect.objectContaining({
        status: 'in_progress',
        percent: Math.round((2 / lesson.steps.length) * 100),
        currentStepId: lesson.steps[2]!.id,
      }),
    })
  })

  it('rejects unknown or duplicated steps and normalizes out-of-order completion', () => {
    const base = {
      lessonKey: lesson.key,
      lessonRevision: lesson.revision,
      assignmentId: null,
    }

    expect(validateLessonProgress(lesson, {
      ...base,
      currentStepId: 'cube:unknown',
      completedStepIds: [],
    })).toEqual({ ok: false, reason: 'unknown_step' })
    expect(validateLessonProgress(lesson, {
      ...base,
      currentStepId: lesson.steps[2]!.id,
      completedStepIds: [lesson.steps[0]!.id, lesson.steps[0]!.id],
    })).toEqual({ ok: false, reason: 'unknown_step' })
    expect(validateLessonProgress(lesson, {
      ...base,
      currentStepId: lesson.steps[1]!.id,
      completedStepIds: [lesson.steps[1]!.id],
    }).ok).toBe(true)
    expect(validateLessonProgress(lesson, {
      ...base,
      currentStepId: lesson.steps[1]!.id,
      completedStepIds: [lesson.steps[2]!.id, lesson.steps[0]!.id],
    })).toEqual({
      ok: true,
      value: expect.objectContaining({
        completedStepIds: [lesson.steps[0]!.id, lesson.steps[2]!.id],
        percent: Math.round((2 / lesson.steps.length) * 100),
      }),
    })
  })

  it('marks a lesson complete only when every contracted step is complete', () => {
    const result = validateLessonProgress(lesson, {
      lessonKey: lesson.key,
      lessonRevision: lesson.revision,
      assignmentId: null,
      currentStepId: lesson.steps.at(-1)!.id,
      completedStepIds: lesson.steps.map((step) => step.id),
    })

    expect(result).toEqual({
      ok: true,
      value: expect.objectContaining({ status: 'completed', percent: 100 }),
    })
  })

  it('adapts valid revision-3 progress to revision 4 without changing step completion', () => {
    const completedStepIds = lesson.steps.slice(0, 4).map((step) => step.id)
    const legacyProgress = {
      lessonKey: lesson.key,
      lessonRevision: 3,
      assignmentId: null,
      currentStepId: lesson.steps[4]!.id,
      completedStepIds,
    }

    expect(adaptLessonProgressRevision(lesson, legacyProgress)).toEqual({
      ...legacyProgress,
      lessonRevision: 4,
    })
    expect(adaptLessonProgressRevision(lesson, {
      ...legacyProgress,
      completedStepIds: [lesson.steps[1]!.id],
    })).toBeNull()
    expect(adaptLessonProgressRevision(lesson, { ...legacyProgress, lessonRevision: 2 })).toBeNull()
  })

  it('keeps self-study and assignment progress in separate contexts', () => {
    const assignmentId = 'af6ca4dc-711c-4ba4-9289-87b0df487b23'

    expect(lessonProgressContextKey()).toBe('self')
    expect(lessonProgressContextKey(assignmentId)).toBe(`assignment:${assignmentId}`)
    expect(lessonResumeHref({
      lessonKey: lesson.key,
      currentStepId: lesson.steps[1]!.id,
      assignmentId,
    })).toBe(`/learn/cube?step=cube%3Aidentify&assignment=${assignmentId}`)
  })

  it('allows one new step anywhere without erasing saved completion', () => {
    const lessonStepIds = lesson.steps.map((step) => step.id)
    const first = lessonStepIds.slice(0, 1)

    expect(canAdvanceLessonProgress({ previousCompletedStepIds: first, nextCompletedStepIds: [], lessonStepIds })).toBe(false)
    expect(canAdvanceLessonProgress({ previousCompletedStepIds: first, nextCompletedStepIds: lessonStepIds.slice(0, 3), lessonStepIds })).toBe(false)
    expect(canAdvanceLessonProgress({ previousCompletedStepIds: first, nextCompletedStepIds: lessonStepIds.slice(0, 2), lessonStepIds })).toBe(true)
    expect(canAdvanceLessonProgress({ previousCompletedStepIds: first, nextCompletedStepIds: [lessonStepIds[0]!, lessonStepIds[4]!], lessonStepIds })).toBe(true)
  })
})
