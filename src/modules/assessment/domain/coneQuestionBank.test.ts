import { describe, expect, it } from 'vitest'
import { CONE_QUESTION_BANK, selectConeAssessment } from './coneQuestionBank'

describe('selectConeAssessment', () => {
  it('keeps a twelve-question bank and selects ten unique explained questions', () => {
    const questions = selectConeAssessment(() => 0.25)

    expect(CONE_QUESTION_BANK).toHaveLength(12)
    expect(questions).toHaveLength(10)
    expect(new Set(questions.map((question) => question.id)).size).toBe(10)
    expect(questions.every((question) => question.options?.some(
      (option) => typeof option === 'string' && option === question.answer,
    ))).toBe(true)
    expect(questions.every((question) => question.explanation)).toBe(true)
    expect(questions.some((question) => question.answer === '15π cm²')).toBe(true)
    expect(questions.some((question) => question.answer === '12π cm³')).toBe(true)
  })
})
