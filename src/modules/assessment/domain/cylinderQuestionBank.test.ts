import { describe, expect, it } from 'vitest'
import { CYLINDER_QUESTION_BANK, selectCylinderAssessment } from './cylinderQuestionBank'

describe('selectCylinderAssessment', () => {
  it('keeps a twelve-question bank and selects ten unique explained questions', () => {
    const questions = selectCylinderAssessment(() => 0.25)

    expect(CYLINDER_QUESTION_BANK).toHaveLength(12)
    expect(questions).toHaveLength(10)
    expect(new Set(questions.map((question) => question.id)).size).toBe(10)
    expect(questions.every((question) => question.options?.some(
      (option) => typeof option === 'string' && option === question.answer,
    ))).toBe(true)
    expect(questions.every((question) => question.explanation)).toBe(true)
    expect(questions.some((question) => question.answer === '30π cm²')).toBe(true)
    expect(questions.some((question) => question.answer === '160π cm³')).toBe(true)
  })
})
