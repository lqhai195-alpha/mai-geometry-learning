import { describe, expect, it } from 'vitest'
import { CORE_LESSON_KEYS } from '@/modules/curriculum/domain/lesson'
import {
  selectPublishedClassroomAssessment,
  selectPublishedStandardAssessment,
} from './questionBankRepository'

describe('published question selection', () => {
  it('keeps the 4/4/2 lesson blueprint and includes a visual question', async () => {
    for (const shapeKey of CORE_LESSON_KEYS) {
      const questions = await selectPublishedStandardAssessment({ shapeKey, random: () => 0.42 })

      expect(questions).toHaveLength(10)
      expect(questions?.filter((question) => question.difficulty === 'easy')).toHaveLength(4)
      expect(questions?.filter((question) => question.difficulty === 'medium')).toHaveLength(4)
      expect(questions?.filter((question) => question.difficulty === 'hard')).toHaveLength(2)
      expect(questions?.some((question) => Boolean(question.assetSpec))).toBe(true)
      for (const question of questions ?? []) {
        const answerIndex = (question.options as string[]).indexOf(question.answer)
        expect(question.correctOptionId).toBe(`option-${answerIndex + 1}`)
        expect((question.answerSpec?.optionDiagnostics as Record<string, { correct?: boolean }>)[`option-${answerIndex + 1}`]?.correct).toBe(true)
      }
    }
  })

  it('includes a visual question in a classroom assessment without changing its size', async () => {
    const questions = await selectPublishedClassroomAssessment({
      shapeKeys: ['cube', 'cylinder', 'sphere'],
      questionCount: 20,
      difficulty: 'medium',
      random: () => 0.31,
    })

    expect(questions).toHaveLength(20)
    expect(questions?.some((question) => Boolean(question.assetSpec))).toBe(true)
  })

  it('supports focused practice and avoids recently issued questions', async () => {
    const first = await selectPublishedStandardAssessment({ shapeKey: 'cube', practiceTopicCode: 'formula', random: () => 0.27 })
    expect(first).toHaveLength(10)
    expect(first?.every((question) => question.practiceTopicCode === 'formula')).toBe(true)

    const next = await selectPublishedStandardAssessment({
      shapeKey: 'cube',
      practiceTopicCode: 'formula',
      excludeQuestionIds: first?.map((question) => question.id),
      random: () => 0.27,
    })
    expect(next).toHaveLength(10)
    expect(next?.some((question) => first?.some((previous) => previous.id === question.id))).toBe(false)
  })

  it('supports a ten-question single-difficulty practice set when capacity exists', async () => {
    const questions = await selectPublishedStandardAssessment({ shapeKey: 'sphere', difficulty: 'hard', random: () => 0.17 })
    expect(questions).toHaveLength(10)
    expect(questions?.every((question) => question.difficulty === 'hard')).toBe(true)
  })

  it('keeps the selected knowledge topic and treats difficulty as a preference when the exact slice is small', async () => {
    const questions = await selectPublishedStandardAssessment({
      shapeKey: 'cube',
      practiceTopicCode: 'fundamentals',
      difficulty: 'hard',
      random: () => 0.19,
    })

    expect(questions).toHaveLength(10)
    expect(questions?.every((question) => question.practiceTopicCode === 'fundamentals')).toBe(true)
    expect(questions?.every((question) => question.difficulty !== 'hard')).toBe(true)
  })

  it('reuses the oldest focused questions only after the unseen pool is exhausted', async () => {
    const first = await selectPublishedStandardAssessment({ shapeKey: 'cube', practiceTopicCode: 'formula', random: () => 0.23 })
    const second = await selectPublishedStandardAssessment({
      shapeKey: 'cube', practiceTopicCode: 'formula', excludeQuestionIds: first?.map((question) => question.id), random: () => 0.23,
    })
    const third = await selectPublishedStandardAssessment({
      shapeKey: 'cube',
      practiceTopicCode: 'formula',
      excludeQuestionIds: [...(first ?? []), ...(second ?? [])].map((question) => question.id),
      random: () => 0.23,
    })

    expect(third).toHaveLength(10)
    expect(third?.every((question) => question.practiceTopicCode === 'formula')).toBe(true)
  })
})
