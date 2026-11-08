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
  cookies: async () => ({
    get: () => state.sessionCookie ? { name: 'mai_learning_session', value: state.sessionCookie } : undefined,
    set: (_name: string, value: string) => { state.sessionCookie = value },
    delete: () => { state.sessionCookie = undefined },
  }),
}))

let client: Client
let database: ReturnType<typeof drizzle<typeof schema>>
let directory: string
const originalAuthSecret = process.env.AUTH_SECRET
const originalAppMode = process.env.NEXT_PUBLIC_APP_MODE

function request(url: string, body?: unknown, method = 'POST') {
  return new Request(url, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

async function addUser(role: 'admin' | 'teacher' | 'student', username: string, teacherId?: string) {
  const { hashPassword } = await import('@/lib/learningAuth')
  const id = crypto.randomUUID()
  await database.insert(schema.learningUsers).values({
    id, name: username, username, email: `${username}@example.invalid`,
    passwordHash: hashPassword('safe-test-password'), role, status: 'active',
  })
  if (role === 'teacher') await database.insert(schema.teacherProfiles).values({ userId: id, teacherCode: `code-${username}` })
  if (role === 'student') await database.insert(schema.studentProfiles).values({ userId: id, teacherId: teacherId! })
  return id
}

async function login(username: string) {
  const route = await import('@/app/api/auth/login/route')
  const response = await route.POST(request('http://test/api/auth/login', { identifier: username, password: 'safe-test-password' }))
  expect(response.status).toBe(200)
}

async function exists(id: string) {
  return (await database.select({ id: schema.learningUsers.id }).from(schema.learningUsers).where(eq(schema.learningUsers.id, id))).length > 0
}

describe('discard unused managed accounts', () => {
  beforeAll(async () => {
    process.env.AUTH_SECRET = 'discard-account-test-secret-with-at-least-32-characters'
    process.env.NEXT_PUBLIC_APP_MODE = 'development'
    directory = await mkdtemp(join(tmpdir(), 'mai-discard-'))
    client = createClient({ url: `file:${join(directory, 'test.db')}` })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })
    state.database = database
  })

  afterAll(async () => {
    state.database = null
    state.sessionCookie = undefined
    client.close()
    await rm(directory, { recursive: true, force: true })
    if (originalAuthSecret === undefined) delete process.env.AUTH_SECRET
    else process.env.AUTH_SECRET = originalAuthSecret
    if (originalAppMode === undefined) delete process.env.NEXT_PUBLIC_APP_MODE
    else process.env.NEXT_PUBLIC_APP_MODE = originalAppMode
  })

  it('lets a teacher delete only an unused student under their management', async () => {
    const teacher = await addUser('teacher', 'discard.teacher1')
    const otherTeacher = await addUser('teacher', 'discard.teacher2')
    const ownStudent = await addUser('student', 'discard.student1', teacher)
    const otherStudent = await addUser('student', 'discard.student2', otherTeacher)
    const studentRoute = await import('@/app/api/management/students/[studentId]/discard/route')
    const teacherRoute = await import('@/app/api/management/teachers/[teacherId]/discard/route')
    await login('discard.teacher1')
    const foreign = await studentRoute.DELETE(request('http://test/discard', { confirmation: 'discard.student2' }, 'DELETE'), { params: Promise.resolve({ studentId: otherStudent }) })
    expect(foreign.status).toBe(404)
    expect(await exists(otherStudent)).toBe(true)
    const noTeacherDeletion = await teacherRoute.DELETE(request('http://test/discard', { confirmation: 'discard.teacher2' }, 'DELETE'), { params: Promise.resolve({ teacherId: otherTeacher }) })
    expect(noTeacherDeletion.status).toBe(403)
    const wrong = await studentRoute.DELETE(request('http://test/discard', { confirmation: 'wrong' }, 'DELETE'), { params: Promise.resolve({ studentId: ownStudent }) })
    expect(wrong.status).toBe(400)
    const review = await studentRoute.GET(request('http://test/discard', undefined, 'GET'), { params: Promise.resolve({ studentId: ownStudent }) })
    expect((await review.json()).review.canDelete).toBe(true)
    const deleted = await studentRoute.DELETE(request('http://test/discard', { confirmation: 'discard.student1' }, 'DELETE'), { params: Promise.resolve({ studentId: ownStudent }) })
    expect(deleted.status).toBe(200)
    expect(await exists(ownStudent)).toBe(false)
    expect(await database.select().from(schema.studentProfiles).where(eq(schema.studentProfiles.userId, ownStudent))).toHaveLength(0)
  })

  it('blocks deletion when learning data or a teacher relationship must be kept', async () => {
    const admin = await addUser('admin', 'discard.admin')
    const teacher = await addUser('teacher', 'discard.usedteacher')
    const student = await addUser('student', 'discard.usedstudent', teacher)
    await database.insert(schema.studentLessonProgress).values({
      id: crypto.randomUUID(), studentId: student, lessonKey: 'cube', contextKey: 'self',
      lessonRevision: 1, currentStepId: 'intro',
    })
    const studentRoute = await import('@/app/api/management/students/[studentId]/discard/route')
    const teacherRoute = await import('@/app/api/management/teachers/[teacherId]/discard/route')
    await login('discard.admin')
    const studentReview = await studentRoute.GET(request('http://test/discard', undefined, 'GET'), { params: Promise.resolve({ studentId: student }) })
    expect((await studentReview.json()).review.blockers).toContain('tiến độ bài học')
    const studentDelete = await studentRoute.DELETE(request('http://test/discard', { confirmation: 'discard.usedstudent' }, 'DELETE'), { params: Promise.resolve({ studentId: student }) })
    expect(studentDelete.status).toBe(409)
    const teacherDelete = await teacherRoute.DELETE(request('http://test/discard', { confirmation: 'discard.usedteacher' }, 'DELETE'), { params: Promise.resolve({ teacherId: teacher }) })
    expect(teacherDelete.status).toBe(409)
    expect(await exists(student)).toBe(true)
    expect(await exists(teacher)).toBe(true)
    expect(await exists(admin)).toBe(true)
    const archivedStudent = await addUser('student', 'discard.archivedstudent', teacher)
    await database.update(schema.learningUsers).set({ status: 'archived', archivedAt: Math.floor(Date.now() / 1000) }).where(eq(schema.learningUsers.id, archivedStudent))
    const archivedDelete = await studentRoute.DELETE(request('http://test/discard', { confirmation: 'discard.archivedstudent' }, 'DELETE'), { params: Promise.resolve({ studentId: archivedStudent }) })
    expect(archivedDelete.status).toBe(409)
    expect(await exists(archivedStudent)).toBe(true)
  })

  it('lets an admin delete an unused teacher and their unused invite', async () => {
    const teacher = await addUser('teacher', 'discard.emptyteacher')
    const unusedStudent = await addUser('student', 'discard.adminstudent', teacher)
    const inviteId = crypto.randomUUID()
    await database.insert(schema.teacherInvites).values({ id: inviteId, tokenHash: crypto.randomUUID(), teacherId: teacher, expiresAt: 2_000_000_000 })
    const route = await import('@/app/api/management/teachers/[teacherId]/discard/route')
    const studentRoute = await import('@/app/api/management/students/[studentId]/discard/route')
    await login('discard.admin')
    const studentDeleted = await studentRoute.DELETE(request('http://test/discard', { confirmation: 'discard.adminstudent' }, 'DELETE'), { params: Promise.resolve({ studentId: unusedStudent }) })
    expect(studentDeleted.status).toBe(200)
    expect(await exists(unusedStudent)).toBe(false)
    const wrong = await route.DELETE(request('http://test/discard', { confirmation: 'wrong' }, 'DELETE'), { params: Promise.resolve({ teacherId: teacher }) })
    expect(wrong.status).toBe(400)
    const deleted = await route.DELETE(request('http://test/discard', { confirmation: 'discard.emptyteacher' }, 'DELETE'), { params: Promise.resolve({ teacherId: teacher }) })
    expect(deleted.status).toBe(200)
    expect(await exists(teacher)).toBe(false)
    expect(await database.select().from(schema.teacherInvites).where(eq(schema.teacherInvites.id, inviteId))).toHaveLength(0)
  })
})
