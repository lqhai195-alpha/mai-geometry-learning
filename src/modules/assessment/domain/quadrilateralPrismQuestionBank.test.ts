import { describe, expect, it } from 'vitest'
import { selectQuadrilateralPrismAssessment } from './quadrilateralPrismQuestionBank'

describe('selectQuadrilateralPrismAssessment', () => {
  it('selects ten unique questions with answers and explanations', () => {
    const questions = selectQuadrilateralPrismAssessment(() => 0.25)
    expect(questions).toHaveLength(10)
    expect(new Set(questions.map((question) => question.id)).size).toBe(10)
    expect(questions.every((question) => question.options?.some((option) => typeof option === 'string' && option === question.answer))).toBe(true)
    expect(questions.every((question) => question.explanation)).toBe(true)
  })
})
