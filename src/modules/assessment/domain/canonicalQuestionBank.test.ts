import { describe, expect, it } from 'vitest'
import { ALL_CANONICAL_QUESTIONS, CANONICAL_QUESTION_BANKS } from './canonicalQuestionBank'

describe('canonical question bank', () => {
  it('publishes a balanced, render-safe bank for all nine shapes', () => {
    expect(ALL_CANONICAL_QUESTIONS).toHaveLength(450)

    for (const questions of Object.values(CANONICAL_QUESTION_BANKS)) {
      expect(questions).toHaveLength(50)
      expect(questions.filter((question) => question.difficulty === 'easy')).toHaveLength(20)
      expect(questions.filter((question) => question.difficulty === 'medium')).toHaveLength(20)
      expect(questions.filter((question) => question.difficulty === 'hard')).toHaveLength(10)
      expect(questions.filter((question) => question.type === 'choice_blank')).toHaveLength(15)
      expect(new Set(questions.map((question) => question.prompt)).size).toBe(50)

      for (const question of questions) {
        expect(question.options).toHaveLength(4)
        expect(question.options).toContain(question.answer)
        expect(question.explanation?.trim()).toBeTruthy()
        expect(question.prompt).not.toMatch(/[\u0000-\u001f]/)
        if (question.type === 'choice_blank') expect(question.prompt).toContain('[[blank]]')
      }
    }
  })
})
