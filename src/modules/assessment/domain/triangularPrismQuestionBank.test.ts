import { describe, expect, it } from 'vitest'
import { selectTriangularPrismAssessment } from './triangularPrismQuestionBank'

describe('selectTriangularPrismAssessment', () => {
  it('selects ten questions across recognition, structure and formulas', () => {
    const questions = selectTriangularPrismAssessment(() => 0.2)
    expect(questions).toHaveLength(10)
    expect(new Set(questions.map((question) => question.id)).size).toBe(10)
    expect(questions.some((question) => question.skill === 'calculation')).toBe(true)
  })
})
