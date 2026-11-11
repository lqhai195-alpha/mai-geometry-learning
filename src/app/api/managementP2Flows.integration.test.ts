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
  get db() { return state.database }, getDb: () => state.database,
  isDbConfigured: () => Boolean(state.database),
}))
vi.mock('next/headers', () => ({ cookies: async () => ({
  get: () => state.sessionCookie ? { name: 'mai_learning_session', value: state.sessionCookie } : undefined,
  set: (_name: string, value: string) => { state.sessionCookie = value },
  delete: () => { state.sessionCookie = undefined },
}) }))

let client: Client
let database: ReturnType<typeof drizzle<typeof schema>>
let directory: string
const ids = { admin: crypto.randomUUID(), teacher: crypto.randomUUID(), other: crypto.randomUUID(), student: crypto.randomUUID() }
const originalSecret = process.env.AUTH_SECRET
const originalMode = process.env.NEXT_PUBLIC_APP_MODE

function request(body: object) {
  return new Request('http://test/api', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
}

describe('Management P2 account and invite flows', () => {
  beforeAll(async () => {
    process.env.AUTH_SECRET = 'management-p2-test-secret-with-at-least-32-characters'
    process.env.NEXT_PUBLIC_APP_MODE = 'development'
    directory = await mkdtemp(join(tmpdir(), 'mai-management-p2-'))
    client = createClient({ url: `file:${join(directory, 'p2.db')}` })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })
    state.database = database
    const { hashPassword } = await import('@/lib/learningAuth')
    await database.insert(schema.learningUsers).values([
      { id: ids.admin, name: 'Admin P2', username: 'admin.p2', email: 'admin.p2@example.invalid', passwordHash: hashPassword('admin-p2-password'), role: 'admin', status: 'active' },
      { id: ids.teacher, name: 'Teacher P2', username: 'teacher.p2', email: 'teacher.p2@example.invalid', passwordHash: hashPassword('teacher-p2-password'), role: 'teacher', status: 'active', mustChangePassword: 1 },
      { id: ids.other, name: 'Other P2', username: 'other.p2', email: 'other.p2@example.invalid', passwordHash: hashPassword('other-p2-password'), role: 'teacher', status: 'active' },
      { id: ids.student, name: 'Student P2', username: 'student.p2', email: 'student.p2@example.invalid', passwordHash: hashPassword('student-p2-password'), role: 'student', status: 'active' },
    ])
    await database.insert(schema.teacherProfiles).values([
      { userId: ids.teacher, teacherCode: '4567', codeStatus: 'active' },
      { userId: ids.other, teacherCode: '4568', codeStatus: 'active' },
    ])
    await database.insert(schema.studentProfiles).values({ userId: ids.student, teacherId: ids.teacher })
  })

  afterAll(async () => {
    state.database = null; state.sessionCookie = undefined
    client.close()
    await rm(directory, { recursive: true, force: true })
    if (originalSecret === undefined) delete process.env.AUTH_SECRET
    else process.env.AUTH_SECRET = originalSecret
    if (originalMode === undefined) delete process.env.NEXT_PUBLIC_APP_MODE
    else process.env.NEXT_PUBLIC_APP_MODE = originalMode
  })

  it('requires password change and stops issuing new invites while old invites can be revoked', async () => {
    const login = await import('@/app/api/auth/login/route')
    const changePassword = await import('@/app/api/auth/change-password/route')
    const classrooms = await import('@/app/api/management/classrooms/route')
    const overviewRoute = await import('@/app/api/management/overview/route')
    const studentRoute = await import('@/app/api/management/students/[studentId]/route')
    const dashboardRoute = await import('@/app/api/dashboard/route')
    const invites = await import('@/app/api/management/teachers/[teacherId]/invites/route')
    const revoke = await import('@/app/api/management/teachers/[teacherId]/invites/[inviteId]/revoke/route')
    const { resolveTeacherEnrollmentCredential } = await import('@/modules/identity/infrastructure/teacherInvite')
    const teacherContext = { params: Promise.resolve({ teacherId: ids.teacher }) }
    const otherContext = { params: Promise.resolve({ teacherId: ids.other }) }

    expect((await login.POST(request({ identifier: 'teacher.p2', password: 'teacher-p2-password' }))).status).toBe(200)
    expect((await classrooms.GET(new Request('http://test/api/management/classrooms'))).status).toBe(403)
    expect((await overviewRoute.GET()).status).toBe(403)
    expect((await studentRoute.GET(new Request('http://test/api'), { params: Promise.resolve({ studentId: ids.student }) })).status).toBe(403)
    expect((await dashboardRoute.GET()).status).toBe(403)
    expect((await invites.POST(request({}), teacherContext)).status).toBe(403)
    expect((await changePassword.POST(request({ password: 'teacher-p2-new-password' }))).status).toBe(200)
    expect((await classrooms.GET(new Request('http://test/api/management/classrooms'))).status).toBe(200)
    expect((await invites.GET(new Request('http://test/api'), otherContext)).status).toBe(403)
    expect((await invites.POST(request({}), teacherContext)).status).toBe(410)
    expect((await resolveTeacherEnrollmentCredential({ credential: '4567' }))?.teacherId).toBe(ids.teacher)

    const { createTeacherInvite } = await import('@/modules/identity/infrastructure/teacherInvite')
    const historicalInvite = createTeacherInvite({ teacherId: ids.teacher, createdBy: ids.admin, maxUses: 3 })
    await database.insert(schema.teacherInvites).values(historicalInvite.record)
    expect((await resolveTeacherEnrollmentCredential({ credential: historicalInvite.token }))?.teacherId).toBe(ids.teacher)
    const listed = await (await invites.GET(new Request('http://test/api'), teacherContext)).json() as { invites: Array<{ id: string; useCount: number; maxUses: number; effectiveStatus: string }> }
    expect(listed.invites).toContainEqual(expect.objectContaining({ id: historicalInvite.record.id, useCount: 0, maxUses: 3, effectiveStatus: 'active' }))
    expect(JSON.stringify(listed)).not.toContain(historicalInvite.token)
    expect((await revoke.POST(request({}), { params: Promise.resolve({ teacherId: ids.other, inviteId: historicalInvite.record.id }) })).status).toBe(403)
    expect((await revoke.POST(request({}), { params: Promise.resolve({ teacherId: ids.teacher, inviteId: historicalInvite.record.id }) })).status).toBe(200)
    expect(await resolveTeacherEnrollmentCredential({ credential: historicalInvite.token })).toBeNull()
    expect((await revoke.POST(request({}), { params: Promise.resolve({ teacherId: ids.teacher, inviteId: historicalInvite.record.id }) })).status).toBe(409)
    const [stored] = await database.select().from(schema.teacherInvites).where(eq(schema.teacherInvites.id, historicalInvite.record.id))
    expect(stored?.status).toBe('revoked')
    expect(stored?.revokedAt).toBeTypeOf('number')

    state.sessionCookie = undefined
    expect((await login.POST(request({ identifier: 'admin.p2', password: 'admin-p2-password' }))).status).toBe(200)
    const adminList = await invites.GET(new Request('http://test/api'), teacherContext)
    expect(adminList.status).toBe(200)
    await expect(adminList.json()).resolves.toMatchObject({ invites: [{ id: historicalInvite.record.id, effectiveStatus: 'revoked' }] })
  })

  it('includes self-practice submissions in recent activity', async () => {
    const now = Math.floor(Date.now() / 1000)
    await database.insert(schema.studentSubmissions).values({
      id: crypto.randomUUID(), studentId: ids.student, shapeKey: 'cube', source: 'self_practice',
      assessmentUnitKey: 'cube:p2', score: 8, total: 10,
      weakTopics: '[]', answers: '{}', createdAt: now,
    })
    const { getManagementOverview } = await import('@/modules/identity/infrastructure/managementRepository')
    const session = { id: ids.teacher, name: 'Teacher P2', username: 'teacher.p2', role: 'teacher' as const, teacherTitle: null, passwordVersion: 2, mustChangePassword: false }
    const overview = await getManagementOverview(session)
    expect(overview.students.find((student) => student.id === ids.student)?.latestActivityAt).toBe(now)
  })
})
