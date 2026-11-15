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
  }),
}))

let client: Client
let database: ReturnType<typeof drizzle<typeof schema>>
let directory: string
const teacherId = crypto.randomUUID()
const studentId = crypto.randomUUID()
const adminId = crypto.randomUUID()
const previousSecret = process.env.AUTH_SECRET
const previousAppMode = process.env.NEXT_PUBLIC_APP_MODE

function request(body: unknown) {
  return new Request('http://test/api/profile/identity', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  })
}

describe('self-service identity profile', () => {
  beforeAll(async () => {
    process.env.AUTH_SECRET = 'identity-profile-test-secret-with-at-least-32-characters'
    process.env.NEXT_PUBLIC_APP_MODE = 'development'
    directory = await mkdtemp(join(tmpdir(), 'mai-identity-profile-'))
    client = createClient({ url: `file:${join(directory, 'profile.db')}` })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })
    state.database = database
    await database.insert(schema.learningUsers).values([
      { id: teacherId, name: 'Mai', username: 'teacher.identity', email: 'teacher.identity@example.invalid', passwordHash: 'test', role: 'teacher' },
      { id: studentId, name: 'An', username: 'student.identity', email: 'student.identity@example.invalid', passwordHash: 'test', role: 'student' },
      { id: adminId, name: 'Admin', username: 'admin.identity', email: 'admin.identity@example.invalid', passwordHash: 'test', role: 'admin' },
    ])
    await database.insert(schema.teacherProfiles).values({ userId: teacherId, teacherCode: '2841', teacherTitle: 'co' })
    await database.insert(schema.studentProfiles).values({ userId: studentId, teacherId })
  })

  afterAll(async () => {
    state.database = null
    state.sessionCookie = undefined
    client.close()
    await rm(directory, { recursive: true, force: true })
    if (previousSecret === undefined) delete process.env.AUTH_SECRET
    else process.env.AUTH_SECRET = previousSecret
    if (previousAppMode === undefined) delete process.env.NEXT_PUBLIC_APP_MODE
    else process.env.NEXT_PUBLIC_APP_MODE = previousAppMode
  })

  async function signIn(id: string, role: 'teacher' | 'student' | 'admin') {
    const { createSessionToken } = await import('@/lib/learningAuth')
    state.sessionCookie = createSessionToken({
      id, name: role === 'teacher' ? 'Cô Mai' : role === 'student' ? 'An' : 'Admin',
      username: `${role}.identity`, role, teacherTitle: role === 'teacher' ? 'co' : null,
      passwordVersion: 1, mustChangePassword: false,
    })
  }

  it('changes a teacher name and title together, then refreshes the signed session', async () => {
    const { PATCH } = await import('./route')
    const { GET } = await import('@/app/api/auth/me/route')
    await signIn(teacherId, 'teacher')
    const response = await PATCH(request({ name: 'Thầy Mai Mới', teacherTitle: 'thay' }))
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({ user: { name: 'Thầy Mai Mới', teacherTitle: 'thay' } })
    const [stored] = await database.select({ name: schema.learningUsers.name, title: schema.teacherProfiles.teacherTitle })
      .from(schema.learningUsers).innerJoin(schema.teacherProfiles, eq(schema.teacherProfiles.userId, schema.learningUsers.id))
      .where(eq(schema.learningUsers.id, teacherId))
    expect(stored).toEqual({ name: 'Mai Mới', title: 'thay' })
    await expect((await GET()).json()).resolves.toMatchObject({ user: { name: 'Thầy Mai Mới', teacherTitle: 'thay' } })
  })

  it('lets a student change only their own name', async () => {
    const { PATCH } = await import('./route')
    await signIn(studentId, 'student')
    expect((await PATCH(request({ name: 'An Bình', teacherTitle: 'co' }))).status).toBe(400)
    const response = await PATCH(request({ name: '  An   Bình  ' }))
    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toMatchObject({ user: { name: 'An Bình', role: 'student' } })
    const [teacher] = await database.select({ name: schema.learningUsers.name }).from(schema.learningUsers)
      .where(eq(schema.learningUsers.id, teacherId))
    expect(teacher?.name).toBe('Mai Mới')
  })

  it('rejects unauthenticated users, admins and invalid names', async () => {
    const { PATCH } = await import('./route')
    state.sessionCookie = undefined
    expect((await PATCH(request({ name: 'Tên mới' }))).status).toBe(401)
    await signIn(adminId, 'admin')
    expect((await PATCH(request({ name: 'Tên mới' }))).status).toBe(403)
    await signIn(studentId, 'student')
    expect((await PATCH(request({ name: 'A' }))).status).toBe(400)
  })
})
