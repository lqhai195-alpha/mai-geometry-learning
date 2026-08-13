import { describe, expect, it } from 'vitest'
import { gradeAssessment } from './grading'
import { matchingAnswerFromPairs } from '@/lib/geo-ai/practice/matching'

describe('gradeAssessment', () => {
  it('computes the score and weak topics on the server model', () => {
    const pairs = [{ left: 'V', right: 'Thể tích' }]
    const result = gradeAssessment([
      { id: 'q1', type: 'choice', topic: 'recognition', prompt: 'Có bao nhiêu đỉnh?', answer: '8 đỉnh' },
      { id: 'q2', type: 'matching', topic: 'matching', prompt: 'Ghép cặp', answer: matchingAnswerFromPairs(pairs), options: pairs },
    ], {
      q1: '6 đỉnh',
      q2: { V: 'Thể tích' },
    })

    expect(result.score).toBe(1)
    expect(result.total).toBe(2)
    expect(result.weakTopics).toEqual(['recognition'])
  })
})
