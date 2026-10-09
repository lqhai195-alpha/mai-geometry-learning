import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import * as schema from '@/db/schema'

const state = vi.hoisted(() => ({ database: null as unknown, sessionCookie: undefined as string | undefined }))

vi.mock('@/db/client', () => ({
  get db() { return state.database },
  getDb: () => state.database,
  isDbConfigured: () => Boolean(state.database),
}))

vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => state.sessionCookie ? { name: 'mai_learning_session', value: state.sessionCookie } : undefined }),
}))

let client: Client
let database: ReturnType<typeof drizzle<typeof schema>>
let directory: string
const teacherId = crypto.randomUUID()
const otherTeacherId = crypto.randomUUID()
const studentId = crypto.randomUUID()
const otherStudentId = crypto.randomUUID()
const originalSecret = process.env.AUTH_SECRET

describe('real-world problem step', () => {
  beforeAll(async () => {
    process.env.AUTH_SECRET = 'real-world-problem-test-secret-with-at-least-32-characters'
    directory = await mkdtemp(join(tmpdir(), 'mai-real-world-problem-'))
    client = createClient({ url: `file:${join(directory, 'flows.db')}` })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })
    state.database = database
    const { hashPassword } = await import('@/lib/learningAuth')
    const passwordHash = hashPassword('safe-password')
    await database.insert(schema.learningUsers).values([
      { id: teacherId, name: 'Cô Mai', username: 'teacher.realworld', email: 'teacher.realworld@example.invalid', passwordHash, role: 'teacher', status: 'active', passwordVersion: 1, mustChangePassword: 0 },
      { id: otherTeacherId, name: 'Thầy Nam', username: 'other.teacher.realworld', email: 'other.teacher.realworld@example.invalid', passwordHash, role: 'teacher', status: 'active', passwordVersion: 1, mustChangePassword: 0 },
      { id: studentId, name: 'Học sinh An', username: 'student.realworld', email: 'student.realworld@example.invalid', passwordHash, role: 'student', status: 'active', passwordVersion: 1, mustChangePassword: 0 },
      { id: otherStudentId, name: 'Học sinh Bình', username: 'other.student.realworld', email: 'other.student.realworld@example.invalid', passwordHash, role: 'student', status: 'active', passwordVersion: 1, mustChangePassword: 0 },
    ])
    await database.insert(schema.studentProfiles).values([
      { userId: studentId, teacherId },
      { userId: otherStudentId, teacherId: otherTeacherId },
    ])
  })

  afterAll(async () => {
    state.database = null
    state.sessionCookie = undefined
    client.close()
    await rm(directory, { recursive: true, force: true })
    if (originalSecret === undefined) delete process.env.AUTH_SECRET
    else process.env.AUTH_SECRET = originalSecret
  })

  it('lets the assigned teacher publish an image problem and the student submit text or a file', async () => {
    const { createSessionToken } = await import('@/lib/learningAuth')
    const route = await import('@/app/api/real-world-problems/[lessonKey]/route')
    const context = { params: Promise.resolve({ lessonKey: 'cube' }) }
    const url = 'http://localhost/api/real-world-problems/cube'
    const signIn = (id: string, username: string, role: 'student' | 'teacher') => {
      state.sessionCookie = createSessionToken({ id, name: username, username, role, teacherTitle: role === 'teacher' ? 'co' : null, passwordVersion: 1, mustChangePassword: false })
    }

    signIn(studentId, 'student.realworld', 'student')
    expect((await (await route.GET(new Request(url), context)).json()).problem).toBeNull()
    const earlyAnswer = new FormData()
    earlyAnswer.set('answerText', 'S = 6a²')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: earlyAnswer }), context)).status).toBe(404)

    signIn(teacherId, 'teacher.realworld', 'teacher')
    const question = new FormData()
    question.set('prompt', 'Một hộp hình lập phương cạnh 4 cm. Tính diện tích toàn phần.')
    question.set('questionImage', new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0])], { type: 'image/png' }), 'cube.png')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: question }), context)).status).toBe(200)

    signIn(otherTeacherId, 'other.teacher.realworld', 'teacher')
    expect((await (await route.GET(new Request(url), context)).json()).problem).toBeNull()

    signIn(studentId, 'student.realworld', 'student')
    const visible = await (await route.GET(new Request(url), context)).json()
    expect(visible.problem.prompt).toContain('cạnh 4 cm')
    expect(visible.problem.imageUrl).toContain('/api/practical/uploads/local')
    const answer = new FormData()
    answer.set('answerText', 'S = 6 × 4² = 96 cm²')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: answer }), context)).status).toBe(200)
    expect((await (await route.GET(new Request(url), context)).json()).submission.answerText).toBe('S = 6 × 4² = 96 cm²')

    const fileAnswer = new FormData()
    fileAnswer.set('answerText', '')
    fileAnswer.set('answerFile', new Blob([new TextEncoder().encode('%PDF-1.4\n')], { type: 'application/pdf' }), 'bai-lam.pdf')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: fileAnswer }), context)).status).toBe(200)
    const submitted = await (await route.GET(new Request(url), context)).json()
    expect(submitted.submission.fileName).toBe('bai-lam.pdf')
    expect(submitted.submission.fileUrl).toContain('/api/practical/uploads/local')
    const replacement = new FormData()
    replacement.set('answerFile', new Blob([new TextEncoder().encode('%PDF-1.4\nnew')], { type: 'application/pdf' }), 'bai-lam-moi.pdf')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: replacement }), context)).status).toBe(200)
    const [cleanedFile] = await database.select().from(schema.objectStorageDeletionOutbox)
      .where(eq(schema.objectStorageDeletionOutbox.reason, 'real_world_answer_file_replaced')).limit(1)
    expect(cleanedFile?.status).toBe('completed')

    signIn(teacherId, 'teacher.realworld', 'teacher')
    expect((await (await route.GET(new Request(url), context)).json()).problemLocked).toBe(true)
    const changedQuestion = new FormData()
    changedQuestion.set('prompt', 'Một câu hỏi khác sau khi học sinh đã nộp bài.')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: changedQuestion }), context)).status).toBe(409)

    signIn(otherStudentId, 'other.student.realworld', 'student')
    expect((await (await route.GET(new Request(url), context)).json()).problem).toBeNull()
  })
})
