import { describe, expect, it } from 'vitest'
import { selectRectangularPrismAssessment } from './rectangularPrismQuestionBank'

describe('selectRectangularPrismAssessment', () => {
  it('selects ten stable questions and only shuffles presentation', () => {
    const questions = selectRectangularPrismAssessment(() => 0.2)
    expect(questions).toHaveLength(10)
    expect(new Set(questions.map((question) => question.id)).size).toBe(10)
    expect(questions.every((question) => question.type === 'choice')).toBe(true)
  })
})
