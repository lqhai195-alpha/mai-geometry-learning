import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { and, eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import * as schema from '@/db/schema'

const state = vi.hoisted(() => ({
  database: null as unknown,
  sessionCookie: undefined as string | undefined,
}))

vi.mock('@/db/client', () => ({
  get db() {
    return state.database
  },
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
let testDirectory: string

const originalEnvironment = {
  authSecret: process.env.AUTH_SECRET,
  appMode: process.env.NEXT_PUBLIC_APP_MODE,
  managementWrite: process.env.MANAGEMENT_V2_WRITE,
  managementRead: process.env.MANAGEMENT_V2_READ,
}

function restoreEnvironment(name: string, value: string | undefined) {
  if (value === undefined) delete process.env[name]
  else process.env[name] = value
}

function jsonRequest(url: string, body?: unknown, method = 'POST') {
  return new Request(url, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

describe('Management V2 dual-write flows', () => {
  beforeAll(async () => {
    process.env.AUTH_SECRET = 'management-v2-test-secret-with-at-least-32-characters'
    process.env.NEXT_PUBLIC_APP_MODE = 'development'
    process.env.MANAGEMENT_V2_WRITE = 'true'
    process.env.MANAGEMENT_V2_READ = 'true'
    testDirectory = await mkdtemp(join(tmpdir(), 'mai-management-v2-'))
    client = createClient({ url: `file:${join(testDirectory, 'flows.db')}` })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })
    state.database = database

    const { hashPassword } = await import('@/lib/learningAuth')
    await database.insert(schema.learningUsers).values({
      id: crypto.randomUUID(),
      name: 'Quản trị V2',
      username: 'admin.v2',
      email: 'admin.v2@example.invalid',
      passwordHash: hashPassword('admin-v2-safe-password'),
      role: 'admin',
      status: 'active',
      passwordVersion: 1,
      mustChangePassword: 0,
    })
  })

  afterAll(async () => {
    state.database = null
    state.sessionCookie = undefined
    client.close()
    await rm(testDirectory, { recursive: true, force: true }).catch(() => undefined)
    restoreEnvironment('AUTH_SECRET', originalEnvironment.authSecret)
    restoreEnvironment('NEXT_PUBLIC_APP_MODE', originalEnvironment.appMode)
    restoreEnvironment('MANAGEMENT_V2_WRITE', originalEnvironment.managementWrite)
    restoreEnvironment('MANAGEMENT_V2_READ', originalEnvironment.managementRead)
  })

  it('keeps registration, ownership and memberships consistent across legacy and V2', async () => {
    const loginRoute = await import('@/app/api/auth/login/route')
    const registerRoute = await import('@/app/api/auth/register/route')
    const enrollmentRoute = await import('@/app/api/auth/enrollment-options/route')
    const teacherRoute = await import('@/app/api/management/teachers/route')
    const studentRoute = await import('@/app/api/management/students/route')
    const studentDetailsRoute = await import('@/app/api/management/students/[studentId]/route')
    const changePasswordRoute = await import('@/app/api/auth/change-password/route')
    const teacherArchiveRoute = await import('@/app/api/management/teachers/[teacherId]/archive/route')
    const academicYearRoute = await import('@/app/api/management/academic-years/route')
    const academicYearDetailsRoute = await import('@/app/api/management/academic-years/[yearId]/route')
    const classroomRoute = await import('@/app/api/management/classrooms/route')
    const classroomDetailsRoute = await import('@/app/api/management/classrooms/[classroomId]/route')
    const moveClassRoute = await import('@/app/api/management/students/[studentId]/move-class/route')
    const archiveStudentRoute = await import('@/app/api/management/students/[studentId]/archive/route')
    const restoreStudentRoute = await import('@/app/api/management/students/[studentId]/restore/route')
    const dashboardRoute = await import('@/app/api/dashboard/route')
    const assignmentRoute = await import('@/app/api/assignments/route')
    const assignmentDetailRoute = await import('@/app/api/assignments/[assignmentId]/route')
    const { studentCanAccessAssignment } = await import('@/modules/classroom/infrastructure/studentAssignmentAccess')
    const { legacyCurriculumAdapter } = await import('@/modules/curriculum/infrastructure/legacyCurriculumAdapter')
    const { assignStudentToClassroomDual } = await import('@/modules/management/infrastructure/managementV2Repository')
    const { hashPassword } = await import('@/lib/learningAuth')

    expect((await loginRoute.POST(jsonRequest('http://test/api/auth/login', {
      identifier: 'admin.v2',
      password: 'admin-v2-safe-password',
    }))).status).toBe(200)

    async function createTeacher(name: string, username: string) {
      const response = await teacherRoute.POST(jsonRequest('http://test/api/management/teachers', {
        name,
        username,
        teacherTitle: 'co',
        phoneNumber: '0901 234 567',
      }))
      expect(response.status).toBe(201)
      return response.json() as Promise<{ teacher: { id: string; teacherCode: string }; temporaryPassword: string }>
    }

    const firstTeacher = await createTeacher('Mai V2', 'teacher.mai.v2')
    const secondTeacher = await createTeacher('Lan V2', 'teacher.lan.v2')

    const registrationWithoutYear = await registerRoute.POST(jsonRequest('http://test/api/auth/register', {
      name: 'Học sinh chưa có năm',
      username: 'student.no.year',
      password: 'student-safe-password',
      passwordConfirmation: 'student-safe-password',
      teacherCode: firstTeacher.teacher.teacherCode,
    }))
    expect(registrationWithoutYear.status).toBe(503)
    await expect(registrationWithoutYear.json()).resolves.toMatchObject({ code: 'REGISTRATION_YEAR_NOT_CONFIGURED' })

    const now = Math.floor(Date.now() / 1000)
    const createYear = await academicYearRoute.POST(jsonRequest('http://test/api/management/academic-years', {
      label: '2026-2027',
      startAt: now - 86_400,
      endAt: now + 31_536_000,
      status: 'active',
    }))
    expect(createYear.status).toBe(201)
    const year = await createYear.json() as { academicYear: { id: string } }
    expect((await academicYearDetailsRoute.PATCH(
      jsonRequest('http://test/api/management/academic-years/year-id', { registrationOpen: true }, 'PATCH'),
      { params: Promise.resolve({ yearId: year.academicYear.id }) },
    )).status).toBe(200)

    const noClassOptions = await enrollmentRoute.POST(jsonRequest('http://test/api/auth/enrollment-options', {
      teacherCode: firstTeacher.teacher.teacherCode,
    }))
    expect(noClassOptions.status).toBe(200)
    await expect(noClassOptions.json()).resolves.toMatchObject({
      classrooms: [],
      classSelectionEnabled: true,
      academicYear: { label: '2026-2027' },
    })

    const unassignedRegistration = await registerRoute.POST(jsonRequest('http://test/api/auth/register', {
      name: 'Học sinh chưa xếp lớp',
      username: 'student.unassigned.v2',
      password: 'student-safe-password',
      passwordConfirmation: 'student-safe-password',
      teacherCode: firstTeacher.teacher.teacherCode,
    }))
    expect(unassignedRegistration.status).toBe(200)
    const unassigned = await unassignedRegistration.json() as { user: { id: string } }
    expect(await database.select().from(schema.classroomMemberships)
      .where(eq(schema.classroomMemberships.studentId, unassigned.user.id))).toHaveLength(0)

    state.sessionCookie = undefined
    await loginRoute.POST(jsonRequest('http://test/api/auth/login', {
      identifier: 'admin.v2',
      password: 'admin-v2-safe-password',
    }))

    async function createClassroom(name: string, gradeLevel: 7 | 8 | 9, teacherId: string) {
      const response = await classroomRoute.POST(jsonRequest('http://test/api/management/classrooms', {
        name,
        academicYearId: year.academicYear.id,
        gradeLevel,
        teacherId,
        status: 'active',
        enrollmentOpen: true,
      }))
      expect(response.status).toBe(201)
      return response.json() as Promise<{ classroom: { id: string } }>
    }

    const firstClassroom = await createClassroom('7A', 7, firstTeacher.teacher.id)
    const secondClassroom = await createClassroom('8A', 8, secondTeacher.teacher.id)
    const [createdClassroom] = await database.select().from(schema.classrooms)
      .where(eq(schema.classrooms.id, firstClassroom.classroom.id))
    expect(createdClassroom).toMatchObject({
      teacherId: firstTeacher.teacher.id,
      currentTeacherId: firstTeacher.teacher.id,
      academicYearId: year.academicYear.id,
      gradeLevel: 7,
    })
    expect(await database.select().from(schema.classroomTeacherAssignments)
      .where(and(
        eq(schema.classroomTeacherAssignments.classroomId, firstClassroom.classroom.id),
        eq(schema.classroomTeacherAssignments.teacherId, firstTeacher.teacher.id),
      ))).toHaveLength(1)

    const missingClassroom = await registerRoute.POST(jsonRequest('http://test/api/auth/register', {
      name: 'Học sinh thiếu lớp',
      username: 'student.missing.class',
      password: 'student-safe-password',
      passwordConfirmation: 'student-safe-password',
      teacherCode: firstTeacher.teacher.teacherCode,
    }))
    expect(missingClassroom.status).toBe(422)
    await expect(missingClassroom.json()).resolves.toMatchObject({ code: 'CLASSROOM_REQUIRED' })

    const foreignClassroom = await registerRoute.POST(jsonRequest('http://test/api/auth/register', {
      name: 'Học sinh chọn sai lớp',
      username: 'student.foreign.class',
      password: 'student-safe-password',
      passwordConfirmation: 'student-safe-password',
      teacherCode: firstTeacher.teacher.teacherCode,
      classroomId: secondClassroom.classroom.id,
    }))
    expect(foreignClassroom.status).toBe(409)
    await expect(foreignClassroom.json()).resolves.toMatchObject({ code: 'CLASSROOM_UNAVAILABLE' })

    const lookupBeforeClose = await enrollmentRoute.POST(jsonRequest('http://test/api/auth/enrollment-options', {
      teacherCode: firstTeacher.teacher.teacherCode,
    }))
    expect(lookupBeforeClose.status).toBe(200)
    expect((await lookupBeforeClose.json() as { classrooms: unknown[] }).classrooms).toHaveLength(1)
    expect((await classroomDetailsRoute.PATCH(
      jsonRequest('http://test/api/management/classrooms/class-id', { enrollmentOpen: false }, 'PATCH'),
      { params: Promise.resolve({ classroomId: firstClassroom.classroom.id }) },
    )).status).toBe(200)
    const closedDuringRegistration = await registerRoute.POST(jsonRequest('http://test/api/auth/register', {
      name: 'Học sinh lớp vừa đóng',
      username: 'student.closed.class',
      password: 'student-safe-password',
      passwordConfirmation: 'student-safe-password',
      teacherCode: firstTeacher.teacher.teacherCode,
      classroomId: firstClassroom.classroom.id,
    }))
    expect(closedDuringRegistration.status).toBe(409)
    expect((await classroomDetailsRoute.PATCH(
      jsonRequest('http://test/api/management/classrooms/class-id', { enrollmentOpen: true }, 'PATCH'),
      { params: Promise.resolve({ classroomId: firstClassroom.classroom.id }) },
    )).status).toBe(200)

    async function registerInFirstClass(username: string) {
      return registerRoute.POST(jsonRequest('http://test/api/auth/register', {
        name: 'Học sinh lớp 7A',
        username,
        password: 'student-safe-password',
        passwordConfirmation: 'student-safe-password',
        teacherCode: firstTeacher.teacher.teacherCode,
        classroomId: firstClassroom.classroom.id,
      }))
    }

    const assignedRegistration = await registerInFirstClass('student.assigned.v2')
    expect(assignedRegistration.status).toBe(200)
    const assigned = await assignedRegistration.json() as { user: { id: string } }
    expect(await database.select().from(schema.classroomStudents)
      .where(eq(schema.classroomStudents.studentId, assigned.user.id))).toHaveLength(1)
    expect(await database.select().from(schema.classroomMemberships)
      .where(and(
        eq(schema.classroomMemberships.studentId, assigned.user.id),
        eq(schema.classroomMemberships.status, 'active'),
      ))).toHaveLength(1)

    const duplicateRequests = await Promise.all([
      registerInFirstClass('student.concurrent.v2'),
      registerInFirstClass('student.concurrent.v2'),
    ])
    expect(duplicateRequests.map((response) => response.status).sort()).toEqual([200, 409])
    expect(await database.select().from(schema.learningUsers)
      .where(eq(schema.learningUsers.username, 'student.concurrent.v2'))).toHaveLength(1)

    state.sessionCookie = undefined
    await loginRoute.POST(jsonRequest('http://test/api/auth/login', {
      identifier: 'admin.v2',
      password: 'admin-v2-safe-password',
    }))
    const archiveTeacher = await teacherArchiveRoute.POST(
      jsonRequest('http://test/api/management/teachers/teacher-id/archive', {
        reason: 'Bàn giao giáo viên phụ trách',
        replacementTeacherId: secondTeacher.teacher.id,
      }),
      { params: Promise.resolve({ teacherId: firstTeacher.teacher.id }) },
    )
    expect(archiveTeacher.status).toBe(200)
    await expect(archiveTeacher.json()).resolves.toMatchObject({
      archived: true,
      transferredClassroomCount: 1,
      archivedClassroomCount: 0,
    })
    const [transferredClassroom] = await database.select().from(schema.classrooms)
      .where(eq(schema.classrooms.id, firstClassroom.classroom.id))
    expect(transferredClassroom).toMatchObject({
      teacherId: secondTeacher.teacher.id,
      currentTeacherId: secondTeacher.teacher.id,
      status: 'active',
    })
    const ownershipHistory = await database.select().from(schema.classroomTeacherAssignments)
      .where(eq(schema.classroomTeacherAssignments.classroomId, firstClassroom.classroom.id))
    expect(ownershipHistory).toHaveLength(2)
    expect(ownershipHistory.filter((period) => period.endedAt === null)).toHaveLength(1)
    const [assignedProfile] = await database.select().from(schema.studentProfiles)
      .where(eq(schema.studentProfiles.userId, assigned.user.id))
    expect(assignedProfile?.teacherId).toBe(secondTeacher.teacher.id)
    expect(await database.select().from(schema.classroomMemberships)
      .where(and(
        eq(schema.classroomMemberships.studentId, assigned.user.id),
        eq(schema.classroomMemberships.status, 'active'),
      ))).toHaveLength(1)

    expect((await moveClassRoute.POST(
      jsonRequest('http://test/api/management/students/student-id/move-class', { classroomId: secondClassroom.classroom.id }),
      { params: Promise.resolve({ studentId: assigned.user.id }) },
    )).status).toBe(200)
    const membershipHistory = await database.select().from(schema.classroomMemberships)
      .where(eq(schema.classroomMemberships.studentId, assigned.user.id))
    expect(membershipHistory).toHaveLength(2)
    expect(membershipHistory.filter((membership) => membership.status === 'active')).toHaveLength(1)
    expect(membershipHistory.find((membership) => membership.status === 'ended')?.endReason).toBe('moved_class')
    const [legacyMembership] = await database.select().from(schema.classroomStudents)
      .where(eq(schema.classroomStudents.studentId, assigned.user.id))
    expect(legacyMembership?.classroomId).toBe(secondClassroom.classroom.id)

    await database.insert(schema.studentSubmissions).values([
      {
        id: crypto.randomUUID(),
        studentId: assigned.user.id,
        shapeKey: 'cube',
        source: 'lesson_practice',
        assessmentUnitKey: 'lesson_practice:cube',
        score: 8,
        total: 10,
        weakTopics: '[]',
        answers: '{}',
        createdAt: now + 10,
      },
      {
        id: crypto.randomUUID(),
        studentId: assigned.user.id,
        shapeKey: 'cube',
        source: 'remediation',
        assessmentUnitKey: 'remediation:cube',
        score: 10,
        total: 10,
        weakTopics: '[]',
        answers: '{}',
        createdAt: now + 20,
      },
    ])
    state.sessionCookie = undefined
    expect((await loginRoute.POST(jsonRequest('http://test/api/auth/login', {
      identifier: 'student.assigned.v2',
      password: 'student-safe-password',
    }))).status).toBe(200)
    const studentDashboardResponse = await dashboardRoute.GET()
    expect(studentDashboardResponse.status).toBe(200)
    await expect(studentDashboardResponse.json()).resolves.toMatchObject({
      dashboard: {
        role: 'student',
        classrooms: [{ id: secondClassroom.classroom.id, name: '8A' }],
        stats: [
          { label: 'Giáo viên phụ trách', value: 'Cô Lan V2', note: 'Lớp 8A' },
          { label: 'Luyện tập đã hoàn thành', value: '1' },
          { label: 'Điểm luyện tập trung bình', value: '8,0/10' },
        ],
        submissions: [{ shapeKey: 'cube', score: 8, total: 10 }],
      },
    })

    state.sessionCookie = undefined
    expect((await loginRoute.POST(jsonRequest('http://test/api/auth/login', {
      identifier: 'admin.v2',
      password: 'admin-v2-safe-password',
    }))).status).toBe(200)

    expect((await archiveStudentRoute.POST(
      jsonRequest('http://test/api/management/students/student-id/archive', { reason: 'Tạm ngừng học' }),
      { params: Promise.resolve({ studentId: assigned.user.id }) },
    )).status).toBe(200)
    expect(await database.select().from(schema.classroomStudents)
      .where(eq(schema.classroomStudents.studentId, assigned.user.id))).toHaveLength(0)
    expect(await database.select().from(schema.classroomMemberships)
      .where(and(
        eq(schema.classroomMemberships.studentId, assigned.user.id),
        eq(schema.classroomMemberships.status, 'active'),
      ))).toHaveLength(0)
    expect((await restoreStudentRoute.POST(
      jsonRequest('http://test/api/management/students/student-id/restore', { classroomId: secondClassroom.classroom.id }),
      { params: Promise.resolve({ studentId: assigned.user.id }) },
    )).status).toBe(200)
    expect(await database.select().from(schema.classroomStudents)
      .where(eq(schema.classroomStudents.studentId, assigned.user.id))).toHaveLength(1)
    expect(await database.select().from(schema.classroomMemberships)
      .where(and(
        eq(schema.classroomMemberships.studentId, assigned.user.id),
        eq(schema.classroomMemberships.status, 'active'),
      ))).toHaveLength(1)

    const rollbackStudentId = crypto.randomUUID()
    await database.insert(schema.learningUsers).values({
      id: rollbackStudentId,
      name: 'Học sinh rollback',
      username: 'student.rollback.v2',
      email: 'student.rollback.v2@student.local.invalid',
      passwordHash: hashPassword('student-safe-password'),
      role: 'student',
      status: 'active',
      passwordVersion: 1,
      mustChangePassword: 0,
    })
    await database.insert(schema.studentProfiles).values({
      userId: rollbackStudentId,
      teacherId: secondTeacher.teacher.id,
    })
    await expect(database.transaction(async (tx) => {
      await assignStudentToClassroomDual(tx, {
        classroomId: secondClassroom.classroom.id,
        studentId: rollbackStudentId,
        actorId: secondTeacher.teacher.id,
        source: 'teacher_assignment',
        now: Math.floor(Date.now() / 1000),
      })
      throw new Error('force transaction rollback')
    })).rejects.toThrow('force transaction rollback')
    expect(await database.select().from(schema.classroomStudents)
      .where(eq(schema.classroomStudents.studentId, rollbackStudentId))).toHaveLength(0)
    expect(await database.select().from(schema.classroomMemberships)
      .where(eq(schema.classroomMemberships.studentId, rollbackStudentId))).toHaveLength(0)

    state.sessionCookie = undefined
    expect((await loginRoute.POST(jsonRequest('http://test/api/auth/login', {
      identifier: 'teacher.lan.v2',
      password: secondTeacher.temporaryPassword,
    }))).status).toBe(200)
    expect((await changePasswordRoute.POST(jsonRequest('http://test/api/auth/change-password', {
      password: 'teacher-lan-new-password',
    }))).status).toBe(200)
    const teacherCreatesStudentInClass = await studentRoute.POST(jsonRequest('http://test/api/management/students', {
      name: 'Học sinh cô Lan tạo',
      username: 'student.created.in.class',
      classroomId: secondClassroom.classroom.id,
    }))
    expect(teacherCreatesStudentInClass.status).toBe(201)
    const createdByTeacher = await teacherCreatesStudentInClass.json() as { student: { id: string; teacherId: string; classroomId: string }; temporaryPassword: string }
    expect(createdByTeacher.student).toMatchObject({ teacherId: secondTeacher.teacher.id, classroomId: secondClassroom.classroom.id })
    const [teacherCreatedMembership] = await database.select().from(schema.classroomMemberships)
      .where(eq(schema.classroomMemberships.studentId, createdByTeacher.student.id))
    expect(teacherCreatedMembership).toMatchObject({ classroomId: secondClassroom.classroom.id, membershipSource: 'teacher_assignment' })
    const teacherCreatesUnassignedStudent = await studentRoute.POST(jsonRequest('http://test/api/management/students', {
      name: 'Học sinh chưa xếp lớp',
      username: 'student.created.unassigned',
      classroomId: null,
    }))
    expect(teacherCreatesUnassignedStudent.status).toBe(201)
    const createdUnassigned = await teacherCreatesUnassignedStudent.json() as { student: { id: string; classroomId: string | null } }
    expect(createdUnassigned.student.classroomId).toBeNull()
    expect(await database.select().from(schema.classroomMemberships)
      .where(eq(schema.classroomMemberships.studentId, createdUnassigned.student.id))).toHaveLength(0)
    const foreignTeacherId = await studentRoute.POST(jsonRequest('http://test/api/management/students', {
      name: 'Học sinh sai giáo viên', username: 'student.foreign.teacher', teacherId: firstTeacher.teacher.id,
    }))
    expect(foreignTeacherId.status).toBe(403)
    const assignedLesson = legacyCurriculumAdapter.getCoreLesson('triangular_pyramid')
    expect(assignedLesson).not.toBeNull()
    expect((await assignmentRoute.POST(jsonRequest('http://test/api/assignments', {
      classroomId: secondClassroom.classroom.id,
      title: 'Sai khối lớp', shapeKey: 'cube',
    }))).status).toBe(400)
    const createLessonAssignment = await assignmentRoute.POST(jsonRequest('http://test/api/assignments', {
      classroomId: secondClassroom.classroom.id,
      title: 'Ôn hình chóp tam giác',
      shapeKey: 'triangular_pyramid',
      instructions: 'Học đủ các bước của bài.',
    }))
    expect(createLessonAssignment.status).toBe(201)
    const { assignment } = await createLessonAssignment.json() as { assignment: { id: string } }
    expect(await studentCanAccessAssignment({ studentId: createdByTeacher.student.id, assignmentId: assignment.id, lessonKey: 'triangular_pyramid' })).toBe(true)
    await database.insert(schema.studentLessonProgress).values({
      id: crypto.randomUUID(), studentId: createdByTeacher.student.id, lessonKey: 'triangular_pyramid',
      contextKey: `assignment:${assignment.id}`, assignmentId: assignment.id,
      lessonRevision: assignedLesson!.revision, currentStepId: assignedLesson!.steps.at(-1)!.id,
      completedStepIds: JSON.stringify(assignedLesson!.steps.map((step) => step.id)), status: 'completed', percent: 100,
    })
    const listedAssignments = await assignmentRoute.GET()
    expect(listedAssignments.status).toBe(200)
    await expect(listedAssignments.json()).resolves.toMatchObject({ assignments: expect.arrayContaining([
      expect.objectContaining({ id: assignment.id, completedCount: 1, students: expect.arrayContaining([
        expect.objectContaining({ id: createdByTeacher.student.id, status: 'completed', percent: 100 }),
      ]) }),
    ]) })
    const teacherDashboardResponse = await dashboardRoute.GET()
    expect(teacherDashboardResponse.status).toBe(200)
    await expect(teacherDashboardResponse.json()).resolves.toMatchObject({
      dashboard: { role: 'teacher', classrooms: expect.arrayContaining([
        expect.objectContaining({ id: firstClassroom.classroom.id }),
        expect.objectContaining({ id: secondClassroom.classroom.id }),
      ]) },
    })
    state.sessionCookie = undefined
    expect((await loginRoute.POST(jsonRequest('http://test/api/auth/login', {
      identifier: 'student.created.in.class', password: createdByTeacher.temporaryPassword,
    }))).status).toBe(200)
    expect((await changePasswordRoute.POST(jsonRequest('http://test/api/auth/change-password', {
      password: 'student-created-new-password',
    }))).status).toBe(200)
    await expect((await dashboardRoute.GET()).json()).resolves.toMatchObject({ dashboard: {
      role: 'student', assignments: expect.arrayContaining([expect.objectContaining({ id: assignment.id, completed: true })]),
    } })
    state.sessionCookie = undefined
    expect((await loginRoute.POST(jsonRequest('http://test/api/auth/login', {
      identifier: 'teacher.lan.v2', password: 'teacher-lan-new-password',
    }))).status).toBe(200)
    expect((await assignmentDetailRoute.PATCH(
      jsonRequest('http://test/api/assignments/assignment-id', { status: 'archived' }, 'PATCH'),
      { params: Promise.resolve({ assignmentId: assignment.id }) },
    )).status).toBe(200)
    expect(await studentCanAccessAssignment({ studentId: createdByTeacher.student.id, assignmentId: assignment.id, lessonKey: 'triangular_pyramid' })).toBe(false)
    expect((await archiveStudentRoute.POST(
      jsonRequest('http://test/api/management/students/student-id/archive', { reason: 'Tài khoản thử' }),
      { params: Promise.resolve({ studentId: createdUnassigned.student.id }) },
    )).status).toBe(200)
    expect((await studentDetailsRoute.DELETE(
      jsonRequest('http://test/api/management/students/student-id', { confirmation: 'student.created.unassigned' }, 'DELETE'),
      { params: Promise.resolve({ studentId: createdUnassigned.student.id }) },
    )).status).toBe(403)
    const newClassPayload = {
      name: '9B', academicYearId: year.academicYear.id, gradeLevel: 9,
      status: 'active', enrollmentOpen: true,
    }
    const newClassResponse = await classroomRoute.POST(jsonRequest('http://test/api/management/classrooms', newClassPayload))
    expect(newClassResponse.status).toBe(201)
    const newClass = await newClassResponse.json() as { classroom: { id: string } }
    const duplicateClassResponse = await classroomRoute.POST(jsonRequest('http://test/api/management/classrooms', newClassPayload))
    expect(duplicateClassResponse.status).toBe(409)
    await expect(duplicateClassResponse.json()).resolves.toMatchObject({ error: 'Tên lớp đã tồn tại trong năm học này.' })
    await database.update(schema.classrooms).set({ status: 'closed' }).where(eq(schema.classrooms.id, newClass.classroom.id))
    const closedClassResponse = await classroomRoute.POST(jsonRequest('http://test/api/management/classrooms', newClassPayload))
    expect(closedClassResponse.status).toBe(409)
    const closedClassError = await closedClassResponse.json() as { error: string }
    expect(closedClassError.error).toContain('đã kết thúc')
    expect(closedClassError.error).not.toContain('Failed query')
    state.sessionCookie = undefined
    expect((await loginRoute.POST(jsonRequest('http://test/api/auth/login', {
      identifier: 'admin.v2', password: 'admin-v2-safe-password',
    }))).status).toBe(200)
    expect((await studentDetailsRoute.DELETE(
      jsonRequest('http://test/api/management/students/student-id', { confirmation: 'student.created.unassigned' }, 'DELETE'),
      { params: Promise.resolve({ studentId: createdUnassigned.student.id }) },
    )).status).toBe(409)
  })
})
