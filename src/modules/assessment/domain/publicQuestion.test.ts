import { describe, expect, it } from 'vitest'
import { matchingAnswerFromPairs } from '@/lib/geo-ai/practice/matching'
import { toPublicQuestion } from './publicQuestion'

describe('toPublicQuestion', () => {
  it('removes the answer and explanation from regular questions', () => {
    const publicQuestion = toPublicQuestion({
      id: 'q1',
      type: 'choice',
      topic: 'recognition',
      prompt: 'Chọn đáp án đúng',
      options: ['A', 'B'],
      answer: 'A',
      explanation: 'A là đáp án đúng.',
    })

    expect(publicQuestion).toEqual({
      id: 'q1',
      type: 'choice',
      topic: 'recognition',
      prompt: 'Chọn đáp án đúng',
      hint: undefined,
      options: ['A', 'B'],
    })
    expect(publicQuestion).not.toHaveProperty('answer')
    expect(publicQuestion).not.toHaveProperty('explanation')
  })

  it('does not expose the correct matching pairs', () => {
    const pairs = [
      { left: 'Sxq', right: 'Diện tích xung quanh' },
      { left: 'V', right: 'Thể tích' },
    ]
    const publicQuestion = toPublicQuestion({
      id: 'q2',
      type: 'matching',
      topic: 'formulas',
      prompt: 'Ghép cặp',
      options: pairs,
      answer: matchingAnswerFromPairs(pairs),
    })

    expect(publicQuestion.matching?.left).toEqual(['Sxq', 'V'])
    expect(publicQuestion.matching?.choices).toEqual(expect.arrayContaining(['Diện tích xung quanh', 'Thể tích']))
    expect(publicQuestion).not.toHaveProperty('options')
    expect(JSON.stringify(publicQuestion)).not.toContain('"right"')
  })
})
