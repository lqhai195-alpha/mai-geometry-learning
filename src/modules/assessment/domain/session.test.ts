import { describe, expect, it } from 'vitest'
import {
  assessmentSessionStartSchema,
  assessmentUnitKey,
  getAssessmentSessionAccess,
  getAssessmentSessionState,
  parseAssessmentSnapshot,
  serializeAssessmentSnapshot,
} from './session'

describe('assessment session snapshot', () => {
  it('keeps an immutable question version for historical grading', () => {
    const original = [{
      id: 'q1', type: 'blank' as const, topic: 'formulas' as const,
      prompt: 'V = ?', answer: 'a^3',
    }]
    const stored = serializeAssessmentSnapshot(original)
    original[0]!.answer = 'changed-later'

    expect(parseAssessmentSnapshot(stored)?.questions[0]?.answer).toBe('a^3')
  })

  it('classifies expired and submitted sessions before grading', () => {
    expect(getAssessmentSessionState({ status: 'active', expiresAt: 99, now: 100 })).toBe('expired')
    expect(getAssessmentSessionState({ status: 'submitted', expiresAt: 999, now: 100 })).toBe('submitted')
    expect(getAssessmentSessionState({ status: 'active', expiresAt: 999, now: 100 })).toBe('active')
    expect(getAssessmentSessionState({ source: 'self_practice', status: 'active', expiresAt: 99, now: 100 })).toBe('active')
    expect(getAssessmentSessionState({ source: 'classroom_exam', status: 'active', expiresAt: 999, deadlineAt: 100, now: 100 })).toBe('expired')
    expect(getAssessmentSessionState({ source: 'lesson_practice', status: 'active', expiresAt: 999, deadlineAt: 100, now: 100 })).toBe('expired')
  })

  it('hides sessions owned by another student', () => {
    expect(getAssessmentSessionAccess({
      ownerStudentId: 'student-b',
      requestingStudentId: 'student-a',
      status: 'active',
      expiresAt: 999,
      now: 100,
    })).toBe('not_found')
  })

  it('creates stable reporting identities for each assessment context', () => {
    expect(assessmentUnitKey({ source: 'self_practice', shapeKey: 'cube' })).toBe('self_practice:cube:all:balanced')
    expect(assessmentUnitKey({ source: 'self_practice', shapeKey: 'cube', practiceTopicCode: 'formula', difficulty: 'medium' })).toBe('self_practice:cube:formula:medium')
    expect(assessmentUnitKey({ source: 'self_practice', shapeKey: 'cube', teacherLevel: 'nhận biết', teacherCategory: 'elements' })).toBe('self_practice:cube:all:balanced:nhận biết:elements')
    expect(assessmentUnitKey({ source: 'classroom_exam', shapeKey: 'cube', classroomExamId: 'exam-1' })).toBe('classroom_exam:exam-1')
    expect(assessmentUnitKey({ source: 'lesson_practice', shapeKey: 'cube', assignmentId: 'assignment-1' })).toBe('assignment:assignment-1')
    expect(assessmentUnitKey({ source: 'teacher_exercise', shapeKey: 'cube', exerciseId: 'exercise-1' })).toBe('teacher_exercise:exercise-1')
  })

  it('requires an explicit exercise id only for teacher exercises', () => {
    const base = { shapeKey: 'cube', blueprint: 'standard' as const, excludeQuestionIds: [] }
    expect(assessmentSessionStartSchema.safeParse({ ...base, source: 'teacher_exercise' }).success).toBe(false)
    expect(assessmentSessionStartSchema.safeParse({
      ...base,
      source: 'teacher_exercise',
      exerciseId: '6be34aa5-07a7-4ea6-aa1e-f82fb3021633',
    }).success).toBe(true)
    expect(assessmentSessionStartSchema.safeParse({
      ...base,
      source: 'lesson_practice',
      exerciseId: '6be34aa5-07a7-4ea6-aa1e-f82fb3021633',
    }).success).toBe(false)
    expect(assessmentSessionStartSchema.safeParse({ ...base, source: 'lesson_practice', teacherCategory: 'volume' }).success).toBe(false)
    expect(assessmentSessionStartSchema.safeParse({ ...base, source: 'self_practice', teacherCategory: 'volume' }).success).toBe(true)
  })
})
