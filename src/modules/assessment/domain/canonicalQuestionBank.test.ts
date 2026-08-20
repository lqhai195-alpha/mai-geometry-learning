import { existsSync } from 'node:fs'
import { join } from 'node:path'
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

    const visualQuestions = ALL_CANONICAL_QUESTIONS.filter((question) => question.assetSpec?.kind === 'question-image')
    expect(visualQuestions.length).toBeGreaterThanOrEqual(40)
    expect(new Set(visualQuestions.map((question) => question.shapeKey))).toHaveLength(9)

    for (const question of visualQuestions) {
      expect(question.assetSpec?.src).toMatch(/^\/question-bank\/visual\//)
      expect(question.assetSpec?.alt).toBeTypeOf('string')
      expect(question.type).toBe('choice')
      expect(question.sourcePage).toBeTypeOf('number')
      expect(question.sourceItemNo).toBeTypeOf('string')
      const assetPath = String(question.assetSpec?.src).replace(/^\//, '')
      expect(existsSync(join(process.cwd(), 'public', assetPath)), assetPath).toBe(true)
    }
  })
})
