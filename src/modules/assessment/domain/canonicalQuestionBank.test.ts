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
        const options = question.options as string[]
        expect(options).toHaveLength(4)
        expect(new Set(options.map((option) => option.trim().toLocaleLowerCase('vi-VN'))).size).toBe(4)
        expect(options).toContain(question.answer)
        expect(question.explanation?.trim()).toBeTruthy()
        expect(question.prompt).not.toMatch(/[\u0000-\u001f]/)
        expect(question.subtopicCode).toMatch(/^[a-z0-9-]+$/)
        if (question.type === 'choice_blank') {
          expect(question.prompt.match(/\[\[blank\]\]/g)).toHaveLength(1)
          expect(question.prompt).not.toContain('Chọn kết quả thích hợp')
          expect(question.prompt).not.toContain(': [[blank]]')
        }
        if (question.difficulty === 'hard') {
          expect(['calculation', 'application', 'reasoning']).toContain(question.skill)
        }
        if (question.difficulty === 'easy' && question.isAiGenerated) {
          expect(['recognition', 'structure', 'formula']).toContain(question.skill)
        }
      }
    }

    const visualQuestions = ALL_CANONICAL_QUESTIONS.filter((question) => question.assetSpec?.kind === 'question-image')
    expect(visualQuestions.length).toBeGreaterThanOrEqual(40)
    expect(new Set(visualQuestions.map((question) => question.shapeKey))).toHaveLength(9)
    expect(visualQuestions.filter((question) => question.assetSpec?.visualOrigin === 'imagegen-from-teacher-reference')).toHaveLength(33)
    expect(visualQuestions.filter((question) => question.assetSpec?.visualOrigin === 'deterministic-teacher-source')).toHaveLength(10)

    for (const question of visualQuestions) {
      expect(question.assetSpec?.src).toMatch(/^\/question-bank\/visual\//)
      expect(question.assetSpec?.alt).toBeTypeOf('string')
      expect(question.type).toBe('choice')
      expect(question.sourcePage).toBeTypeOf('number')
      expect(question.sourceItemNo).toBeTypeOf('string')
      const assetPath = String(question.assetSpec?.src).replace(/^\//, '')
      expect(existsSync(join(process.cwd(), 'public', assetPath)), assetPath).toBe(true)
      expect(question.sourceKind).toBe('teacher_source_visual')
      expect(question.isAiGenerated).toBe(false)
    }
  })
})
