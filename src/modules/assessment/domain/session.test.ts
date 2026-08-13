import { describe, expect, it } from 'vitest'
import {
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
})
