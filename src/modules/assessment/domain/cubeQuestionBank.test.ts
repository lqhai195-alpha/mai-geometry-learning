import { describe, expect, it } from 'vitest'
import { CUBE_QUESTION_BANK, selectCubeAssessment } from './cubeQuestionBank'

describe('cube question bank', () => {
  it('contains thirty multiple-choice drafts with explanations', () => {
    expect(CUBE_QUESTION_BANK).toHaveLength(30)
    expect(new Set(CUBE_QUESTION_BANK.map((question) => question.id)).size).toBe(30)
    expect(CUBE_QUESTION_BANK.every((question) => question.type === 'choice')).toBe(true)
    expect(CUBE_QUESTION_BANK.every((question) => question.options.length === 4)).toBe(true)
    expect(CUBE_QUESTION_BANK.every((question) => question.options.includes(question.answer))).toBe(true)
    expect(CUBE_QUESTION_BANK.every((question) => question.explanation.length > 0)).toBe(true)
  })

  it('selects ten balanced questions and changes the session mix', () => {
    const first = selectCubeAssessment(() => 0.1)
    const second = selectCubeAssessment(() => 0.9)
    expect(first).toHaveLength(10)
    expect(new Set(first.map((question) => question.id)).size).toBe(10)
    expect(first.filter((question) => question.skill === 'recognition')).toHaveLength(2)
    expect(first.filter((question) => question.skill === 'structure')).toHaveLength(2)
    expect(first.filter((question) => question.skill === 'formula')).toHaveLength(2)
    expect(first.filter((question) => question.skill === 'calculation')).toHaveLength(2)
    expect(first.filter((question) => question.skill === 'application')).toHaveLength(1)
    expect(first.filter((question) => question.skill === 'reasoning')).toHaveLength(1)
    expect(first.map((question) => question.id)).not.toEqual(second.map((question) => question.id))
  })
})
