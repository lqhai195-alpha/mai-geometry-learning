import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { and, eq } from 'drizzle-orm'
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

const ids = {
  admin: crypto.randomUUID(), teacher: crypto.randomUUID(), student: crypto.randomUUID(),
  year: crypto.randomUUID(), nextYear: crypto.randomUUID(), classroom: crypto.randomUUID(),
  definition: crypto.randomUUID(), version: crypto.randomUUID(), exam: crypto.randomUUID(), assignment: crypto.randomUUID(),
  otherClassroom: crypto.randomUUID(),
}
let client: Client
let database: ReturnType<typeof drizzle<typeof schema>>
let directory: string
const originalSecret = process.env.AUTH_SECRET
const originalMode = process.env.NEXT_PUBLIC_APP_MODE

function patch(body: object) {
  return new Request('http://test/management', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
}

describe('Management P1 lifecycle', () => {
  beforeAll(async () => {
    process.env.AUTH_SECRET = 'management-p1-test-secret-with-at-least-32-characters'
    process.env.NEXT_PUBLIC_APP_MODE = 'development'
    directory = await mkdtemp(join(tmpdir(), 'mai-management-p1-'))
    client = createClient({ url: `file:${join(directory, 'p1.db')}` })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })
    state.database = database
    const { hashPassword } = await import('@/lib/learningAuth')
    const now = Math.floor(Date.now() / 1000)
    await database.insert(schema.learningUsers).values([
      { id: ids.admin, name: 'Admin P1', username: 'admin.p1', email: 'admin.p1@example.invalid', passwordHash: hashPassword('admin-p1-safe-password'), role: 'admin', status: 'active' },
      { id: ids.teacher, name: 'Teacher P1', username: 'teacher.p1', email: 'teacher.p1@example.invalid', passwordHash: hashPassword('teacher-p1-safe-password'), role: 'teacher', status: 'active' },
      { id: ids.student, name: 'Student P1', username: 'student.p1', email: 'student.p1@example.invalid', passwordHash: hashPassword('student-p1-safe-password'), role: 'student', status: 'active' },
    ])
    await database.insert(schema.teacherProfiles).values({ userId: ids.teacher, teacherCode: 'P1TEACHER', codeStatus: 'active' })
    await database.insert(schema.studentProfiles).values({ userId: ids.student, teacherId: ids.teacher })
    await database.insert(schema.academicYears).values([
      { id: ids.year, label: '2040-2041', startAt: now - 1000, endAt: now + 100_000, status: 'active', createdBy: ids.admin },
      { id: ids.nextYear, label: '2041-2042', startAt: now + 100_000, endAt: now + 200_000, status: 'planning', registrationOpen: 1, createdBy: ids.admin },
    ])
    await database.insert(schema.classrooms).values({
      id: ids.classroom, teacherId: ids.teacher, currentTeacherId: ids.teacher,
      academicYearId: ids.year, name: '7A P1', normalizedName: '7a p1',
      joinCode: 'P1CL01', gradeLevel: 7, status: 'active', createdBy: ids.admin,
    })
    await database.insert(schema.classrooms).values({
      id: ids.otherClassroom, teacherId: ids.teacher, currentTeacherId: ids.teacher,
      academicYearId: ids.year, name: '7B P1', normalizedName: '7b p1',
      joinCode: 'P1CL02', gradeLevel: 7, status: 'archived', createdBy: ids.admin,
    })
    await database.insert(schema.classroomMemberships).values({
      id: crypto.randomUUID(), classroomId: ids.classroom, studentId: ids.student,
      academicYearId: ids.year, isPrimary: 1, status: 'active', joinedAt: now - 100,
      membershipSource: 'admin_assignment', addedBy: ids.admin,
    })
    await database.insert(schema.assignments).values({
      id: ids.assignment, classroomId: ids.classroom, teacherId: ids.teacher,
      title: 'Ôn hình lập phương', shapeKey: 'cube', createdAt: now - 70,
    })
    await database.insert(schema.studentLessonProgress).values({
      id: crypto.randomUUID(), studentId: ids.student, lessonKey: 'cube',
      contextKey: `assignment:${ids.assignment}`, assignmentId: ids.assignment,
      lessonRevision: 1, currentStepId: 'cube:identify', status: 'completed', percent: 100,
      lastActivityAt: now - 30,
    })
    await database.insert(schema.studentSubmissions).values({
      id: crypto.randomUUID(), studentId: ids.student, shapeKey: 'cube', source: 'lesson_practice',
      assessmentUnitKey: 'cube:p1', teacherIdAtSubmission: ids.teacher,
      classroomIdAtSubmission: ids.classroom, academicYearIdAtSubmission: ids.year,
      score: 8, total: 10, weakTopics: '[]', answers: '{}', createdAt: now - 50,
    })
    await database.insert(schema.studentSubmissions).values({
      id: crypto.randomUUID(), studentId: ids.student, shapeKey: 'cube', source: 'lesson_practice',
      assessmentUnitKey: 'cube:other', teacherIdAtSubmission: ids.teacher,
      classroomIdAtSubmission: ids.otherClassroom, academicYearIdAtSubmission: ids.year,
      score: 2, total: 10, weakTopics: '[]', answers: '{}', createdAt: now - 40,
    })
    await database.insert(schema.assessmentDefinitions).values({
      id: ids.definition, ownerTeacherId: ids.teacher, createdBy: ids.teacher,
      title: 'Exam P1', gradeLevel: 7, status: 'published',
    })
    await database.insert(schema.assessmentDefinitionVersions).values({
      id: ids.version, definitionId: ids.definition, version: 1, blueprintVersion: 'p1',
      shapeKey: 'cube', questionSnapshot: '[]', questionCount: 1, checksum: 'p1',
      publishedBy: ids.teacher, publishedAt: now - 50,
    })
    await database.insert(schema.classroomExams).values({
      id: ids.exam, classroomId: ids.classroom, definitionVersionId: ids.version,
      createdBy: ids.teacher, openAt: now + 100, closeAt: now + 1000,
      durationSeconds: 300, status: 'scheduled',
    })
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

  it('guards exams, preserves closed reports, and enforces the year lifecycle', async () => {
    const login = await import('@/app/api/auth/login/route')
    const classroomRoute = await import('@/app/api/management/classrooms/[classroomId]/route')
    const assignmentRoute = await import('@/app/api/assignments/route')
    const overviewRoute = await import('@/app/api/management/overview/route')
    const yearRoute = await import('@/app/api/management/academic-years/[yearId]/route')
    const analyticsRoute = await import('@/app/api/management/student-learning-analytics/route')
    const { findCurrentAcademicYear, findRegistrationYear } = await import('@/modules/management/infrastructure/managementV2Repository')
    const classroomContext = { params: Promise.resolve({ classroomId: ids.classroom }) }
    const yearContext = { params: Promise.resolve({ yearId: ids.year }) }
    const nextYearContext = { params: Promise.resolve({ yearId: ids.nextYear }) }
    expect((await findCurrentAcademicYear())?.id).toBe(ids.year)
    expect((await findRegistrationYear())?.id).toBe(ids.nextYear)

    expect((await login.POST(new Request('http://test/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ identifier: 'teacher.p1', password: 'teacher-p1-safe-password' }) }))).status).toBe(200)
    await expect((await overviewRoute.GET()).json()).resolves.toMatchObject({ overview: {
      currentAcademicYearId: ids.year, registrationAcademicYearId: ids.nextYear,
    } })
    const blocked = await classroomRoute.PATCH(patch({ status: 'closed' }), classroomContext)
    expect(blocked.status).toBe(409)
    expect((await blocked.json() as { error: string }).error).toContain('bài kiểm tra')
    expect((await database.select().from(schema.classroomMemberships).where(eq(schema.classroomMemberships.classroomId, ids.classroom)))[0]?.status).toBe('active')
    expect((await database.select().from(schema.classroomReportingSnapshots)).length).toBe(0)

    state.sessionCookie = undefined
    expect((await login.POST(new Request('http://test/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ identifier: 'admin.p1', password: 'admin-p1-safe-password' }) }))).status).toBe(200)
    expect((await yearRoute.PATCH(patch({ status: 'closed' }), yearContext)).status).toBe(409)
    state.sessionCookie = undefined
    expect((await login.POST(new Request('http://test/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ identifier: 'teacher.p1', password: 'teacher-p1-safe-password' }) }))).status).toBe(200)

    await database.update(schema.classroomExams).set({ status: 'closed', closeAt: Math.floor(Date.now() / 1000) - 1 }).where(eq(schema.classroomExams.id, ids.exam))
    expect((await classroomRoute.PATCH(patch({ status: 'closed' }), classroomContext)).status).toBe(200)
    const [closedClassroom] = await database.select().from(schema.classrooms).where(eq(schema.classrooms.id, ids.classroom))
    const closedAt = closedClassroom?.closedAt
    expect(closedAt).toBeGreaterThan(0)
    const later = vi.spyOn(Date, 'now').mockReturnValue((closedAt! + 60) * 1000)
    try {
      expect((await classroomRoute.PATCH(patch({ enrollmentOpen: false }), classroomContext)).status).toBe(200)
      const [stillClosed] = await database.select().from(schema.classrooms).where(eq(schema.classrooms.id, ids.classroom))
      expect(stillClosed?.closedAt).toBe(closedAt)
    } finally {
      later.mockRestore()
    }
    const detail = await (await classroomRoute.GET(new Request('http://test/classroom'), classroomContext)).json() as { students: Array<{ id: string }>; snapshot: { activeMemberCount: number; submissionCount: number; studentAverageCount: number } }
    expect(detail.students.map((student) => student.id)).toContain(ids.student)
    expect(detail.snapshot).toMatchObject({ activeMemberCount: 1, submissionCount: 1, studentAverageCount: 1 })
    const assignedAfterClose = await (await assignmentRoute.GET()).json() as { assignments: Array<{ id: string; completedCount: number; students: Array<{ id: string }> }> }
    expect(assignedAfterClose.assignments.find((assignment) => assignment.id === ids.assignment)).toMatchObject({
      completedCount: 1, students: [{ id: ids.student }],
    })
    const analytics = await analyticsRoute.GET(new Request(`http://test/api/management/student-learning-analytics?view=topic&classroomId=${ids.classroom}&lessonKey=cube`))
    expect(analytics.status).toBe(200)
    await expect(analytics.json()).resolves.toMatchObject({ analytics: { historical: true, rows: [{ studentId: ids.student, practice: { attemptCount: 1 } }] } })
    expect((await classroomRoute.PATCH(patch({ status: 'archived' }), classroomContext)).status).toBe(200)
    const [archivedClassroom] = await database.select().from(schema.classrooms).where(eq(schema.classrooms.id, ids.classroom))
    const archivedAt = archivedClassroom?.archivedAt
    expect(archivedAt).toBeGreaterThan(0)
    const evenLater = vi.spyOn(Date, 'now').mockReturnValue((archivedAt! + 60) * 1000)
    try {
      expect((await classroomRoute.PATCH(patch({ enrollmentOpen: false }), classroomContext)).status).toBe(200)
      const [stillArchived] = await database.select().from(schema.classrooms).where(eq(schema.classrooms.id, ids.classroom))
      expect(stillArchived?.archivedAt).toBe(archivedAt)
      expect(stillArchived?.closedAt).toBe(closedAt)
    } finally {
      evenLater.mockRestore()
    }
    expect((await database.select().from(schema.classroomReportingSnapshots)).length).toBe(1)
    await database.delete(schema.learningUsers).where(eq(schema.learningUsers.id, ids.student))
    const afterDeletion = await (await classroomRoute.GET(new Request('http://test/classroom'), classroomContext)).json() as { students: unknown[]; snapshot: { activeMemberCount: number; submissionCount: number } }
    expect(afterDeletion.students).toHaveLength(0)
    expect(afterDeletion.snapshot).toMatchObject({ activeMemberCount: 1, submissionCount: 1 })

    state.sessionCookie = undefined
    expect((await login.POST(new Request('http://test/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ identifier: 'admin.p1', password: 'admin-p1-safe-password' }) }))).status).toBe(200)
    expect((await yearRoute.PATCH(patch({ status: 'active' }), nextYearContext)).status).toBe(409)
    expect((await yearRoute.PATCH(patch({ status: 'closed' }), yearContext)).status).toBe(200)
    expect((await yearRoute.PATCH(patch({ status: 'active' }), yearContext)).status).toBe(409)
    expect((await yearRoute.PATCH(patch({ status: 'active' }), nextYearContext)).status).toBe(200)
    expect((await findCurrentAcademicYear())?.id).toBe(ids.nextYear)
    expect((await yearRoute.PATCH(patch({ status: 'closed' }), nextYearContext)).status).toBe(200)
    const [nextYear] = await database.select().from(schema.academicYears).where(eq(schema.academicYears.id, ids.nextYear))
    expect(nextYear?.registrationOpen).toBe(0)
  })
})
