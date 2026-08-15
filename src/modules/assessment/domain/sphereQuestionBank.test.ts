import { describe, expect, it } from 'vitest'
import { selectSphereAssessment, SPHERE_QUESTION_BANK } from './sphereQuestionBank'

describe('selectSphereAssessment', () => {
  it('keeps a twelve-question bank and selects ten unique explained questions', () => {
    const questions = selectSphereAssessment(() => 0.25)

    expect(SPHERE_QUESTION_BANK).toHaveLength(12)
    expect(questions).toHaveLength(10)
    expect(new Set(questions.map((question) => question.id)).size).toBe(10)
    expect(questions.every((question) => question.options?.some(
      (option) => typeof option === 'string' && option === question.answer,
    ))).toBe(true)
    expect(questions.every((question) => question.explanation)).toBe(true)
    expect(questions.some((question) => question.answer === '36π cm²')).toBe(true)
    expect(questions.some((question) => question.answer === '288π cm³')).toBe(true)
  })
})
