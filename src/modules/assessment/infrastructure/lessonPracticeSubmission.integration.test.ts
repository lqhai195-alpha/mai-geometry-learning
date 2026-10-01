import { createClient, type Client } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import * as schema from '@/db/schema'
import { serializeAssessmentSnapshot } from '../domain/session'

const state = vi.hoisted(() => ({ database: null as unknown }))

vi.mock('@/db/client', () => ({
  get db() { return state.database },
}))

let client: Client
let database: ReturnType<typeof drizzle<typeof schema>>
let testDirectory: string

describe('lesson practice timeout', () => {
  beforeAll(async () => {
    testDirectory = await mkdtemp(join(tmpdir(), 'mai-lesson-practice-'))
    client = createClient({ url: `file:${join(testDirectory, 'practice.db')}` })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })
    state.database = database
    await database.insert(schema.learningUsers).values({
      id: 'lesson-student', name: 'Student', username: 'lesson.student',
      email: 'lesson.student@example.invalid', passwordHash: 'hash', role: 'student',
    })
    await database.insert(schema.assessmentSessions).values({
      id: 'lesson-session', studentId: 'lesson-student', shapeKey: 'rectangular_prism',
      source: 'lesson_practice', blueprint: 'standard', status: 'active',
      questionSnapshot: serializeAssessmentSnapshot([
        { id: 'q1', type: 'choice', topic: 'recognition', prompt: 'Số đỉnh?', answer: '8', options: ['6', '8'] },
        { id: 'q2', type: 'choice', topic: 'formulas', prompt: 'Thể tích?', answer: 'abc', options: ['abc', 'ab'] },
      ]),
      startedAt: 1000, deadlineAt: 1900, expiresAt: 8200,
    })
    await database.insert(schema.assessmentSessionDrafts).values({
      sessionId: 'lesson-session', answers: JSON.stringify({ q1: '8' }),
      currentQuestionId: 'q2', answeredCount: 1, revision: 1,
    })
    await database.insert(schema.assessmentSessions).values({
      id: 'legacy-session', studentId: 'lesson-student', shapeKey: 'cube',
      source: 'lesson_practice', blueprint: 'standard', status: 'active',
      questionSnapshot: serializeAssessmentSnapshot([
        { id: 'q1', type: 'choice', topic: 'recognition', prompt: 'Số đỉnh?', answer: '8', options: ['6', '8'] },
      ]),
      startedAt: 1000, deadlineAt: null, expiresAt: 8200,
    })
  })

  afterAll(async () => {
    state.database = null
    client.close()
    await rm(testDirectory, { recursive: true, force: true })
  })

  it('grades the saved answers exactly once when the 15-minute deadline passes', async () => {
    const { finalizeExpiredLessonPracticeSession } = await import('./lessonPracticeSubmission')
    const [session] = await database.select().from(schema.assessmentSessions)
    expect(await finalizeExpiredLessonPracticeSession(session!, 1899)).toBeNull()

    const first = await finalizeExpiredLessonPracticeSession(session!, 1900)
    expect(first).toMatchObject({ answers: { q1: '8' }, result: { score: 1, total: 2 } })
    expect(await finalizeExpiredLessonPracticeSession(session!, 1901)).toMatchObject({ submissionId: first?.submissionId })

    const submissions = await database.select().from(schema.studentSubmissions)
    expect(submissions).toHaveLength(1)
    expect(submissions[0]).toMatchObject({ score: 1, submissionReason: 'timeout' })
    expect((await database.select().from(schema.assessmentSessions)).find((row) => row.id === 'lesson-session')?.status).toBe('auto_submitted')
    expect(await database.select().from(schema.assessmentSessionDrafts)).toHaveLength(0)
  })

  it('sets a deadline on an active session created before timed practice', async () => {
    const { setLessonPracticeDeadline } = await import('./practiceSessionRepository')
    const updated = await setLessonPracticeDeadline('legacy-session', 1900)
    expect(updated?.deadlineAt).toBe(1900)
    expect((await setLessonPracticeDeadline('legacy-session', 2000))?.deadlineAt).toBe(1900)
  })
})
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
