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
      expect(questions?.some((question) => question.assetSpec?.kind === 'question-image')).toBe(true)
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
    expect(questions?.some((question) => question.assetSpec?.kind === 'question-image')).toBe(true)
  })
})
