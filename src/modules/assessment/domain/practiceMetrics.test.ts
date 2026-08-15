import { describe, expect, it } from 'vitest'
import { averageStudentScores, summarizeLatestPracticeAttempts, type PracticeAttempt } from './practiceMetrics'

function attempt(overrides: Partial<PracticeAttempt> & Pick<PracticeAttempt, 'id' | 'studentId'>): PracticeAttempt {
  return {
    shapeKey: 'cube',
    source: 'lesson_practice',
    exerciseId: null,
    assignmentId: null,
    score: 5,
    total: 10,
    createdAt: 1,
    ...overrides,
  }
}

describe('practice metrics', () => {
  it('keeps only the latest attempt for each student and quiz identity', () => {
    const summaries = summarizeLatestPracticeAttempts([
      attempt({ id: 'a1', studentId: 'student-a', score: 4, createdAt: 1 }),
      attempt({ id: 'a2', studentId: 'student-a', score: 8, createdAt: 2 }),
      attempt({ id: 'a3', studentId: 'student-a', shapeKey: 'cylinder', score: 6, createdAt: 3 }),
      attempt({ id: 'a4', studentId: 'student-a', source: 'remediation', score: 10, createdAt: 4 }),
    ])

    expect(summaries.get('student-a')).toEqual({
      studentId: 'student-a',
      completedQuizCount: 2,
      averageScore10: 7,
      bestScore10: 8,
      latestSubmissionAt: 3,
    })
  })

  it('weights each student equally in a teacher average', () => {
    const summaries = summarizeLatestPracticeAttempts([
      attempt({ id: 'a1', studentId: 'student-a', score: 8 }),
      attempt({ id: 'a2', studentId: 'student-a', shapeKey: 'cylinder', score: 6 }),
      attempt({ id: 'b1', studentId: 'student-b', score: 9 }),
    ])

    expect(averageStudentScores(summaries.values())).toBe(8)
  })
})
