import { describe, expect, it } from 'vitest'
import { buildStudentLearningRecord, type LearningRecordAttemptRow } from './studentLearningRecord'

const lessons = [
  { key: 'cube', title: 'Hình lập phương', shortTitle: 'Lập phương', band: 'grade-7' as const },
  { key: 'cylinder', title: 'Hình trụ', shortTitle: 'Hình trụ', band: 'grade-9' as const },
]

function attempt(overrides: Partial<LearningRecordAttemptRow>): LearningRecordAttemptRow {
  return {
    id: 'attempt-1',
    studentId: 'student-1',
    shapeKey: 'cube',
    source: 'lesson_practice',
    exerciseId: null,
    assignmentId: null,
    score: 6,
    total: 10,
    weakTopics: [],
    selfAssessment: null,
    createdAt: 10,
    ...overrides,
  }
}

describe('student learning record', () => {
  it('merges progress contexts into one lesson and keeps every main attempt', () => {
    const record = buildStudentLearningRecord({
      studentId: 'student-1',
      lessonDefinitions: lessons,
      progressRows: [
        { lessonKey: 'cube', contextKey: 'self', status: 'in_progress', percent: 50, lastActivityAt: 10, completedAt: null },
        { lessonKey: 'cube', contextKey: 'assignment:a', status: 'completed', percent: 100, lastActivityAt: 20, completedAt: 20 },
      ],
      attemptRows: [
        attempt({ id: 'attempt-1', score: 6, createdAt: 10 }),
        attempt({ id: 'attempt-2', score: 9, createdAt: 20 }),
        attempt({ id: 'attempt-3', score: 8, createdAt: 30 }),
      ],
    })

    const cube = record.lessons[0]!
    expect(cube.status).toBe('completed')
    expect(cube.contexts).toEqual(['self', 'assignment:a'])
    expect(cube.practice.attemptCount).toBe(3)
    expect(cube.practice.latestScore10).toBe(8)
    expect(cube.practice.bestScore10).toBe(9)
    expect(cube.practice.attempts.map((item) => item.attemptNumber)).toEqual([3, 2, 1])
    expect(record.summary.mainAttemptCount).toBe(3)
    expect(record.summary.completedLessons).toBe(1)
  })

  it('excludes remediation and classroom exams from practice history and averages', () => {
    const record = buildStudentLearningRecord({
      studentId: 'student-1',
      lessonDefinitions: lessons,
      progressRows: [],
      attemptRows: [
        attempt({ id: 'attempt-1', score: 5, createdAt: 10 }),
        attempt({ id: 'attempt-2', score: 8, createdAt: 20 }),
        attempt({ id: 'attempt-3', source: 'remediation', score: 10, createdAt: 30 }),
        attempt({ id: 'attempt-4', shapeKey: 'cylinder', score: 6, createdAt: 40 }),
        attempt({ id: 'attempt-5', source: 'classroom_exam', score: 10, createdAt: 50 }),
      ],
    })

    expect(record.summary.mainAttemptCount).toBe(3)
    expect(record.summary.completedQuizCount).toBe(2)
    expect(record.summary.averageScore10).toBe(7)
    expect(record.lessons[0]!.practice.attemptCount).toBe(2)
    expect(record.lessons[1]!.practice.latestScore10).toBe(6)
    expect(record.summary.latestActivityAt).toBe(50)
  })
})
