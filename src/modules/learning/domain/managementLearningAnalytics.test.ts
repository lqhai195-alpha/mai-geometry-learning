import { describe, expect, it } from 'vitest'
import { summarizeLearningAnalyticsAttempts } from './managementLearningAnalytics'

describe('summarizeLearningAnalyticsAttempts', () => {
  it('keeps every valid attempt while separating latest and best scores', () => {
    const summaries = summarizeLearningAnalyticsAttempts([
      { id: 'a', studentId: 'student-1', score: 9, total: 10, createdAt: 10 },
      { id: 'b', studentId: 'student-1', score: 6, total: 10, createdAt: 20 },
      { id: 'c', studentId: 'student-1', score: 4, total: 0, createdAt: 30 },
    ])

    expect(summaries.get('student-1')).toEqual({
      attemptCount: 2,
      latestScore: 6,
      latestTotal: 10,
      latestScore10: 6,
      bestScore10: 9,
      latestAt: 20,
    })
  })

  it('uses the id as a stable tie breaker for attempts submitted together', () => {
    const summaries = summarizeLearningAnalyticsAttempts([
      { id: 'attempt-a', studentId: 'student-1', score: 5, total: 10, createdAt: 20 },
      { id: 'attempt-b', studentId: 'student-1', score: 8, total: 10, createdAt: 20 },
    ])

    expect(summaries.get('student-1')?.latestScore10).toBe(8)
  })
})
