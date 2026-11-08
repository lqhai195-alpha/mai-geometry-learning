import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { eq } from 'drizzle-orm'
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
const originalAuthSecret = process.env.AUTH_SECRET
const originalAppMode = process.env.NEXT_PUBLIC_APP_MODE

async function jsonRequest(url: string, body?: unknown, method = 'POST') {
  return new Request(url, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

describe('critical account, learning, and management flows', () => {
  beforeAll(async () => {
    process.env.AUTH_SECRET = 'critical-flow-test-secret-with-at-least-32-characters'
    process.env.NEXT_PUBLIC_APP_MODE = 'development'
    testDirectory = await mkdtemp(join(tmpdir(), 'mai-critical-flows-'))
    client = createClient({ url: `file:${join(testDirectory, 'flows.db')}` })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })
    state.database = database

    const { hashPassword } = await import('@/lib/learningAuth')
    await database.insert(schema.learningUsers).values({
      id: crypto.randomUUID(),
      name: 'Quản trị kiểm thử',
      username: 'admin.e2e',
      email: 'admin.e2e@example.invalid',
      passwordHash: hashPassword('admin-safe-password'),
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
    if (originalAuthSecret === undefined) delete process.env.AUTH_SECRET
    else process.env.AUTH_SECRET = originalAuthSecret
    if (originalAppMode === undefined) delete process.env.NEXT_PUBLIC_APP_MODE
    else process.env.NEXT_PUBLIC_APP_MODE = originalAppMode
  })

  it('connects admin, teacher, student, progress, assessment, and password recovery', async () => {
    const loginRoute = await import('@/app/api/auth/login/route')
    const teacherRoute = await import('@/app/api/management/teachers/route')
    const teacherUpdateRoute = await import('@/app/api/management/teachers/[teacherId]/route')
    const studentRoute = await import('@/app/api/management/students/route')
    const studentDetailsRoute = await import('@/app/api/management/students/[studentId]/route')
    const studentArchiveRoute = await import('@/app/api/management/students/[studentId]/archive/route')
    const studentRestoreRoute = await import('@/app/api/management/students/[studentId]/restore/route')
    const studentTransferRoute = await import('@/app/api/management/students/[studentId]/transfer/route')
    const teacherArchiveRoute = await import('@/app/api/management/teachers/[teacherId]/archive/route')
    const teacherRestoreRoute = await import('@/app/api/management/teachers/[teacherId]/restore/route')
    const classroomStudentRoute = await import('@/app/api/classrooms/[classroomId]/students/route')
    const teacherResultsRoute = await import('@/app/api/teacher/results/route')
    const registerRoute = await import('@/app/api/auth/register/route')
    const progressRoute = await import('@/app/api/student/progress/route')
    const learningRecordRoute = await import('@/app/api/student/learning-record/route')
    const assessmentRoute = await import('@/app/api/student/assessment-sessions/route')
    const submissionRoute = await import('@/app/api/student/submissions/route')
    const overviewRoute = await import('@/app/api/management/overview/route')
    const resetRoute = await import('@/app/api/management/users/[userId]/reset-password/route')
    const meRoute = await import('@/app/api/auth/me/route')
    const changePasswordRoute = await import('@/app/api/auth/change-password/route')
    const contactRoute = await import('@/app/api/profile/contact/route')
    const { legacyCurriculumAdapter } = await import('@/modules/curriculum/infrastructure/legacyCurriculumAdapter')

    const wrongLogin = await loginRoute.POST(await jsonRequest('http://test/api/auth/login', {
      identifier: 'admin.e2e',
      password: 'wrong-password',
    }))
    expect(wrongLogin.status).toBe(401)

    const adminLogin = await loginRoute.POST(await jsonRequest('http://test/api/auth/login', {
      identifier: 'admin.e2e',
      password: 'admin-safe-password',
    }))
    expect(adminLogin.status).toBe(200)

    const createTeacher = await teacherRoute.POST(await jsonRequest('http://test/api/management/teachers', {
      name: 'Mai kiểm thử',
      username: 'teacher.e2e',
      teacherTitle: 'co',
      phoneNumber: '0901 234 567',
    }))
    expect(createTeacher.status).toBe(201)
    const createdTeacher = await createTeacher.json() as {
      teacher: { id: string; name: string; teacherCode: string; teacherTitle: string; phoneNumber: string; displayPhone: string }
      temporaryPassword: string
      teacherInvite: { token: string; expiresAt: number; maxUses: number }
    }
    expect(createdTeacher.teacher.teacherCode).toMatch(/^[1-9]\d{3}$/)
    expect(createdTeacher.teacher.name).toBe('Cô Mai kiểm thử')
    expect(createdTeacher.teacher.teacherTitle).toBe('co')
    expect(createdTeacher.teacher.phoneNumber).toBe('+84901234567')
    expect(createdTeacher.teacher.displayPhone).toBe('0901 234 567')
    expect(createdTeacher.temporaryPassword).toMatch(/^\d{6}$/)
    expect(createdTeacher.teacherInvite.token).toMatch(/^mai_inv_[A-Za-z0-9_-]{43}$/)
    const [storedInvite] = await database.select().from(schema.teacherInvites)
      .where(eq(schema.teacherInvites.teacherId, createdTeacher.teacher.id)).limit(1)
    expect(storedInvite?.tokenHash).not.toBe(createdTeacher.teacherInvite.token)

    const updateTeacher = await teacherUpdateRoute.PATCH(
      await jsonRequest('http://test/api/management/teachers/teacher-id', {
        name: 'Mai kiểm thử cập nhật',
        username: 'teacher.updated',
        teacherTitle: 'co',
        phoneNumber: '0909 222 333',
      }, 'PATCH'),
      { params: Promise.resolve({ teacherId: createdTeacher.teacher.id }) },
    )
    expect(updateTeacher.status).toBe(200)
    await expect(updateTeacher.json()).resolves.toMatchObject({
      teacher: {
        id: createdTeacher.teacher.id,
        name: 'Cô Mai kiểm thử cập nhật',
        rawName: 'Mai kiểm thử cập nhật',
        username: 'teacher.updated',
        phoneNumber: '+84909222333',
      },
    })

    state.sessionCookie = undefined
    const teacherLogin = await loginRoute.POST(await jsonRequest('http://test/api/auth/login', {
      identifier: 'teacher.updated',
      password: createdTeacher.temporaryPassword,
    }))
    expect(teacherLogin.status).toBe(200)
    const teacherCannotCreateStudent = await studentRoute.POST(await jsonRequest('http://test/api/management/students', {
      name: 'Không được tạo',
      username: 'forbidden.student',
      teacherId: createdTeacher.teacher.id,
    }))
    expect(teacherCannotCreateStudent.status).toBe(403)
    const teacherPasswordChange = await changePasswordRoute.POST(await jsonRequest('http://test/api/auth/change-password', {
      password: 'teacher-new-safe-password',
    }))
    expect(teacherPasswordChange.status).toBe(200)
    const updateTeacherContact = await contactRoute.PATCH(await jsonRequest('http://test/api/profile/contact', {
      phoneNumber: '0935 111 222',
    }, 'PATCH'))
    expect(updateTeacherContact.status).toBe(200)
    const updatedTeacherContact = await updateTeacherContact.json() as { contact: { phoneNumber: string; displayPhone: string } }
    expect(updatedTeacherContact.contact.phoneNumber).toBe('+84935111222')
    expect(updatedTeacherContact.contact.displayPhone).toBe('0935 111 222')

    const teacherCreatesStudent = await studentRoute.POST(await jsonRequest('http://test/api/management/students', {
      name: 'Học sinh do giáo viên tạo',
      username: 'student.teacher.created',
    }))
    expect(teacherCreatesStudent.status).toBe(201)
    const teacherCreatedStudent = await teacherCreatesStudent.json() as {
      student: { id: string; teacherId: string }
      temporaryPassword: string
    }
    expect(teacherCreatedStudent.student.teacherId).toBe(createdTeacher.teacher.id)
    expect(teacherCreatedStudent.temporaryPassword).toMatch(/^\d{6}$/)
    const [teacherCreatedProfile] = await database.select().from(schema.studentProfiles)
      .where(eq(schema.studentProfiles.userId, teacherCreatedStudent.student.id)).limit(1)
    expect(teacherCreatedProfile?.teacherId).toBe(createdTeacher.teacher.id)

    state.sessionCookie = undefined
    const invalidTeacherRegistration = await registerRoute.POST(await jsonRequest('http://test/api/auth/register', {
      name: 'Học sinh thử',
      username: 'student.e2e',
      password: 'student-safe-password',
      passwordConfirmation: 'student-safe-password',
      teacherInvite: `mai_inv_${'A'.repeat(43)}`,
    }))
    expect(invalidTeacherRegistration.status).toBe(404)

    const registration = await registerRoute.POST(await jsonRequest('http://test/api/auth/register', {
      name: 'Học sinh thử',
      username: 'student.e2e',
      password: 'student-safe-password',
      passwordConfirmation: 'student-safe-password',
      teacherInvite: createdTeacher.teacherInvite.token,
    }))
    expect(registration.status).toBe(200)
    const registered = await registration.json() as { user: { id: string } }
    const studentCookieBeforeReset = state.sessionCookie
    const [profile] = await database.select().from(schema.studentProfiles)
      .where(eq(schema.studentProfiles.userId, registered.user.id)).limit(1)
    expect(profile?.teacherId).toBe(createdTeacher.teacher.id)
    const [consumedInvite] = await database.select().from(schema.teacherInvites)
      .where(eq(schema.teacherInvites.id, storedInvite!.id)).limit(1)
    expect(consumedInvite?.useCount).toBe(1)
    const studentTeacherContact = await contactRoute.GET()
    expect(studentTeacherContact.status).toBe(200)
    await expect(studentTeacherContact.json()).resolves.toMatchObject({
      contact: {
        name: 'Cô Mai kiểm thử cập nhật',
        phoneNumber: '+84935111222',
        displayPhone: '0935 111 222',
      },
    })

    const lesson = legacyCurriculumAdapter.getCoreLesson('cube')
    expect(lesson).not.toBeNull()
    const firstStep = lesson!.steps[0]!
    const secondStep = lesson!.steps[1]!
    const saveProgress = await progressRoute.PATCH(await jsonRequest('http://test/api/student/progress', {
      lessonKey: lesson!.key,
      lessonRevision: lesson!.revision,
      currentStepId: secondStep.id,
      completedStepIds: [firstStep.id],
    }, 'PATCH'))
    expect(saveProgress.status).toBe(200)
    const savedProgress = await saveProgress.json() as { progress: { percent: number; resumeHref: string } }
    expect(savedProgress.progress.percent).toBeGreaterThan(0)
    expect(savedProgress.progress.resumeHref).toContain('/learn/cube')

    const assessment = await assessmentRoute.POST(await jsonRequest('http://test/api/student/assessment-sessions', {
      shapeKey: 'cube',
      source: 'lesson_practice',
      blueprint: 'standard',
      excludeQuestionIds: [],
    }))
    expect(assessment.status).toBe(201)
    const assessmentPayload = await assessment.json() as {
      session: { id: string; questions: Array<{ id: string }> }
    }
    expect(assessmentPayload.session.questions).toHaveLength(10)
    const answers = Object.fromEntries(assessmentPayload.session.questions.map((question) => [question.id, '']))
    const submission = await submissionRoute.POST(await jsonRequest('http://test/api/student/submissions', {
      sessionId: assessmentPayload.session.id,
      answers,
      selfAssessment: 'Cần ôn lại',
    }))
    expect(submission.status).toBe(200)
    const submissionPayload = await submission.json() as { result: { total: number } }
    expect(submissionPayload.result.total).toBe(10)
    const ownLearningRecord = await learningRecordRoute.GET()
    expect(ownLearningRecord.status).toBe(200)
    await expect(ownLearningRecord.json()).resolves.toMatchObject({
      record: {
        studentId: registered.user.id,
        summary: { mainAttemptCount: 1, completedQuizCount: 1 },
        lessons: expect.arrayContaining([
          expect.objectContaining({ key: 'cube', practice: expect.objectContaining({ attemptCount: 1 }) }),
        ]),
      },
    })

    state.sessionCookie = undefined
    await loginRoute.POST(await jsonRequest('http://test/api/auth/login', {
      identifier: 'admin.e2e',
      password: 'admin-safe-password',
    }))

    const createSecondTeacher = await teacherRoute.POST(await jsonRequest('http://test/api/management/teachers', {
      name: 'Nam phụ trách',
      username: 'teacher.second',
      teacherTitle: 'thay',
      phoneNumber: '0912 345 678',
    }))
    expect(createSecondTeacher.status).toBe(201)
    const secondTeacher = await createSecondTeacher.json() as {
      teacher: { id: string; name: string }
      temporaryPassword: string
    }

    state.sessionCookie = undefined
    expect((await loginRoute.POST(await jsonRequest('http://test/api/auth/login', {
      identifier: 'teacher.updated',
      password: 'teacher-new-safe-password',
    }))).status).toBe(200)
    const teacherCannotAssignAnotherTeacher = await studentRoute.POST(await jsonRequest('http://test/api/management/students', {
      name: 'Học sinh ngoài phạm vi',
      username: 'student.wrong.teacher',
      teacherId: secondTeacher.teacher.id,
    }))
    expect(teacherCannotAssignAnotherTeacher.status).toBe(403)
    state.sessionCookie = undefined
    expect((await loginRoute.POST(await jsonRequest('http://test/api/auth/login', {
      identifier: 'admin.e2e',
      password: 'admin-safe-password',
    }))).status).toBe(200)

    const createManagedStudent = await studentRoute.POST(await jsonRequest('http://test/api/management/students', {
      name: 'Học sinh do quản trị tạo',
      username: 'student.managed',
      teacherId: createdTeacher.teacher.id,
    }))
    expect(createManagedStudent.status).toBe(201)
    const managedStudentCreated = await createManagedStudent.json() as {
      student: { id: string; name: string; username: string; teacherId: string; teacherName: string }
      temporaryPassword: string
    }
    expect(managedStudentCreated.temporaryPassword).toMatch(/^\d{6}$/)
    expect(managedStudentCreated.student.teacherId).toBe(createdTeacher.teacher.id)
    expect(managedStudentCreated.student.teacherName).toBe('Cô Mai kiểm thử cập nhật')

    const updateManagedStudent = await studentDetailsRoute.PATCH(
      await jsonRequest('http://test/api/management/students/student-id', {
        name: 'Học sinh đã cập nhật',
        username: 'student.managed.updated',
      }, 'PATCH'),
      { params: Promise.resolve({ studentId: managedStudentCreated.student.id }) },
    )
    expect(updateManagedStudent.status).toBe(200)
    await expect(updateManagedStudent.json()).resolves.toMatchObject({
      student: {
        id: managedStudentCreated.student.id,
        name: 'Học sinh đã cập nhật',
        username: 'student.managed.updated',
      },
    })

    state.sessionCookie = undefined
    expect((await loginRoute.POST(await jsonRequest('http://test/api/auth/login', {
      identifier: 'teacher.updated',
      password: 'teacher-new-safe-password',
    }))).status).toBe(200)
    const teacherUpdatesOwnStudent = await studentDetailsRoute.PATCH(
      await jsonRequest('http://test/api/management/students/student-id', {
        name: 'Học sinh do cô Mai cập nhật',
        username: 'student.managed.updated',
      }, 'PATCH'),
      { params: Promise.resolve({ studentId: managedStudentCreated.student.id }) },
    )
    expect(teacherUpdatesOwnStudent.status).toBe(200)
    state.sessionCookie = undefined
    expect((await loginRoute.POST(await jsonRequest('http://test/api/auth/login', {
      identifier: 'admin.e2e',
      password: 'admin-safe-password',
    }))).status).toBe(200)

    const oldClassroomId = crypto.randomUUID()
    await database.insert(schema.classrooms).values({
      id: oldClassroomId,
      teacherId: createdTeacher.teacher.id,
      name: 'Lớp cũ cần dọn quyền',
      joinCode: 'OLD001',
      status: 'active',
    })
    await database.insert(schema.classroomStudents).values({
      id: crypto.randomUUID(),
      classroomId: oldClassroomId,
      studentId: managedStudentCreated.student.id,
    })

    const transferManagedStudent = await studentTransferRoute.POST(
      await jsonRequest('http://test/api/management/students/student-id/transfer', {
        newTeacherId: secondTeacher.teacher.id,
        reason: 'Điều chỉnh giáo viên phụ trách',
      }),
      { params: Promise.resolve({ studentId: managedStudentCreated.student.id }) },
    )
    expect(transferManagedStudent.status).toBe(200)
    await expect(transferManagedStudent.json()).resolves.toMatchObject({
      transferred: true,
      teacher: { id: secondTeacher.teacher.id, name: 'Thầy Nam phụ trách' },
      removedClassroomCount: 1,
    })
    const [transferredProfile] = await database.select().from(schema.studentProfiles)
      .where(eq(schema.studentProfiles.userId, managedStudentCreated.student.id)).limit(1)
    expect(transferredProfile?.teacherId).toBe(secondTeacher.teacher.id)
    const oldMembership = await database.select().from(schema.classroomStudents)
      .where(eq(schema.classroomStudents.studentId, managedStudentCreated.student.id))
    expect(oldMembership).toHaveLength(0)

    state.sessionCookie = undefined
    expect((await loginRoute.POST(await jsonRequest('http://test/api/auth/login', {
      identifier: 'teacher.updated',
      password: 'teacher-new-safe-password',
    }))).status).toBe(200)
    const teacherCannotUpdateTransferredStudent = await studentDetailsRoute.PATCH(
      await jsonRequest('http://test/api/management/students/student-id', {
        name: 'Không được sửa',
        username: 'student.managed.updated',
      }, 'PATCH'),
      { params: Promise.resolve({ studentId: managedStudentCreated.student.id }) },
    )
    expect(teacherCannotUpdateTransferredStudent.status).toBe(404)

    state.sessionCookie = undefined
    const secondTeacherLogin = await loginRoute.POST(await jsonRequest('http://test/api/auth/login', {
      identifier: 'teacher.second',
      password: secondTeacher.temporaryPassword,
    }))
    expect(secondTeacherLogin.status).toBe(200)
    expect((await changePasswordRoute.POST(await jsonRequest('http://test/api/auth/change-password', {
      password: 'second-teacher-safe-password',
    }))).status).toBe(200)

    const secondClassroomId = crypto.randomUUID()
    await database.insert(schema.classrooms).values({
      id: secondClassroomId,
      teacherId: secondTeacher.teacher.id,
      name: 'Lớp giáo viên thứ hai',
      joinCode: 'NEW001',
      status: 'active',
    })
    const cannotAddAnotherTeachersStudent = await classroomStudentRoute.POST(
      await jsonRequest('http://test/api/classrooms/classroom-id/students', { username: 'student.e2e' }),
      { params: Promise.resolve({ classroomId: secondClassroomId }) },
    )
    expect(cannotAddAnotherTeachersStudent.status).toBe(404)

    await database.insert(schema.classroomStudents).values({
      id: crypto.randomUUID(),
      classroomId: secondClassroomId,
      studentId: registered.user.id,
    })
    const staleMembershipResults = await teacherResultsRoute.GET(new Request('http://test/api/teacher/results'))
    expect(staleMembershipResults.status).toBe(200)
    await expect(staleMembershipResults.json()).resolves.toEqual({ results: [] })

    const teacherArchivesOwnStudent = await studentArchiveRoute.POST(
      await jsonRequest('http://test/api/management/students/student-id/archive', { reason: 'Không còn thuộc phạm vi quản lý' }),
      { params: Promise.resolve({ studentId: managedStudentCreated.student.id }) },
    )
    expect(teacherArchivesOwnStudent.status).toBe(200)
    const archivedManagedStudentLogin = await loginRoute.POST(await jsonRequest('http://test/api/auth/login', {
      identifier: 'student.managed.updated',
      password: managedStudentCreated.temporaryPassword,
    }))
    expect(archivedManagedStudentLogin.status).toBe(401)
    expect((await studentRestoreRoute.POST(
      await jsonRequest('http://test/api/management/students/student-id/restore'),
      { params: Promise.resolve({ studentId: managedStudentCreated.student.id }) },
    )).status).toBe(200)

    state.sessionCookie = undefined
    await loginRoute.POST(await jsonRequest('http://test/api/auth/login', {
      identifier: 'admin.e2e',
      password: 'admin-safe-password',
    }))

    const overview = await overviewRoute.GET()
    expect(overview.status).toBe(200)
    const overviewPayload = await overview.json() as {
      overview: { students: Array<{ id: string; attempts: number; completedQuizCount: number; averageScore10: number | null; progress: unknown[] }> }
    }
    const managedStudent = overviewPayload.overview.students.find((student) => student.id === registered.user.id)
    expect(managedStudent?.attempts).toBe(1)
    expect(managedStudent?.completedQuizCount).toBe(1)
    expect(managedStudent?.averageScore10).not.toBeNull()
    expect(managedStudent?.progress).toHaveLength(1)
    const managedLearningRecord = await studentDetailsRoute.GET(
      new Request(`http://test/api/management/students/${registered.user.id}`),
      { params: Promise.resolve({ studentId: registered.user.id }) },
    )
    expect(managedLearningRecord.status).toBe(200)
    await expect(managedLearningRecord.json()).resolves.toMatchObject({
      details: {
        student: { id: registered.user.id },
        learningRecord: { summary: { mainAttemptCount: 1 } },
      },
    })

    const reset = await resetRoute.POST(
      await jsonRequest(`http://test/api/management/users/${registered.user.id}/reset-password`),
      { params: Promise.resolve({ userId: registered.user.id }) },
    )
    expect(reset.status).toBe(200)
    const resetPayload = await reset.json() as { temporaryPassword: string }
    expect(resetPayload.temporaryPassword).toMatch(/^\d{6}$/)

    state.sessionCookie = studentCookieBeforeReset
    const oldSession = await meRoute.GET()
    expect(await oldSession.json()).toEqual({ user: null })

    state.sessionCookie = undefined
    const temporaryLogin = await loginRoute.POST(await jsonRequest('http://test/api/auth/login', {
      identifier: 'student.e2e',
      password: resetPayload.temporaryPassword,
    }))
    const temporaryLoginPayload = await temporaryLogin.json() as { user: { mustChangePassword: boolean } }
    expect(temporaryLogin.status).toBe(200)
    expect(temporaryLoginPayload.user.mustChangePassword).toBe(true)

    const changePassword = await changePasswordRoute.POST(await jsonRequest('http://test/api/auth/change-password', {
      password: 'student-new-safe-password',
    }))
    expect(changePassword.status).toBe(200)
    const currentSession = await meRoute.GET()
    const currentSessionPayload = await currentSession.json() as { user: { mustChangePassword: boolean } }
    expect(currentSessionPayload.user.mustChangePassword).toBe(false)

    state.sessionCookie = undefined
    await loginRoute.POST(await jsonRequest('http://test/api/auth/login', {
      identifier: 'admin.e2e',
      password: 'admin-safe-password',
    }))
    const archiveTeacherWithTransfer = await teacherArchiveRoute.POST(
      await jsonRequest('http://test/api/management/teachers/teacher-id/archive', {
        reason: 'Ngừng tham gia hệ thống',
        replacementTeacherId: secondTeacher.teacher.id,
      }),
      { params: Promise.resolve({ teacherId: createdTeacher.teacher.id }) },
    )
    expect(archiveTeacherWithTransfer.status).toBe(200)
    await expect(archiveTeacherWithTransfer.json()).resolves.toMatchObject({
      archived: true,
      transferredStudentCount: 2,
      archivedClassroomCount: 1,
    })
    const [archivedTeacher] = await database.select().from(schema.learningUsers)
      .where(eq(schema.learningUsers.id, createdTeacher.teacher.id)).limit(1)
    const [archivedTeacherProfile] = await database.select().from(schema.teacherProfiles)
      .where(eq(schema.teacherProfiles.userId, createdTeacher.teacher.id)).limit(1)
    expect(archivedTeacher?.status).toBe('archived')
    expect(archivedTeacherProfile?.codeStatus).toBe('inactive')
    const [studentAfterTeacherArchive] = await database.select().from(schema.studentProfiles)
      .where(eq(schema.studentProfiles.userId, registered.user.id)).limit(1)
    expect(studentAfterTeacherArchive?.teacherId).toBe(secondTeacher.teacher.id)
    const [teacherCreatedStudentAfterArchive] = await database.select().from(schema.studentProfiles)
      .where(eq(schema.studentProfiles.userId, teacherCreatedStudent.student.id)).limit(1)
    expect(teacherCreatedStudentAfterArchive?.teacherId).toBe(secondTeacher.teacher.id)
    const archivedTeacherLogin = await loginRoute.POST(await jsonRequest('http://test/api/auth/login', {
      identifier: 'teacher.updated',
      password: 'teacher-new-safe-password',
    }))
    expect(archivedTeacherLogin.status).toBe(401)

    const learningRecordAfterTransfer = await studentDetailsRoute.GET(
      new Request(`http://test/api/management/students/${registered.user.id}`),
      { params: Promise.resolve({ studentId: registered.user.id }) },
    )
    expect(learningRecordAfterTransfer.status).toBe(200)
    await expect(learningRecordAfterTransfer.json()).resolves.toMatchObject({
      details: { learningRecord: { summary: { mainAttemptCount: 1 } } },
    })
    expect((await teacherRestoreRoute.POST(
      await jsonRequest('http://test/api/management/teachers/teacher-id/restore'),
      { params: Promise.resolve({ teacherId: createdTeacher.teacher.id }) },
    )).status).toBe(200)

    expect((await studentArchiveRoute.POST(
      await jsonRequest('http://test/api/management/students/student-id/archive', { reason: 'Theo yêu cầu của người dùng' }),
      { params: Promise.resolve({ studentId: managedStudentCreated.student.id }) },
    )).status).toBe(200)
    const prematurePermanentDeletion = await studentDetailsRoute.DELETE(
      await jsonRequest('http://test/api/management/students/student-id', { confirmation: 'student.managed.updated' }, 'DELETE'),
      { params: Promise.resolve({ studentId: managedStudentCreated.student.id }) },
    )
    expect(prematurePermanentDeletion.status).toBe(409)
    await expect(prematurePermanentDeletion.json()).resolves.toMatchObject({
      error: 'Tài khoản vẫn đang trong thời gian có thể khôi phục.',
    })
    await database.update(schema.learningUsers).set({
      archivedAt: Math.floor(Date.now() / 1000) - (31 * 24 * 60 * 60),
    }).where(eq(schema.learningUsers.id, managedStudentCreated.student.id))
    const permanentDeletion = await studentDetailsRoute.DELETE(
      await jsonRequest('http://test/api/management/students/student-id', { confirmation: 'student.managed.updated' }, 'DELETE'),
      { params: Promise.resolve({ studentId: managedStudentCreated.student.id }) },
    )
    expect(permanentDeletion.status).toBe(200)
    await expect(permanentDeletion.json()).resolves.toEqual({ deleted: true, mediaCleanup: 'not_needed' })
    expect(await database.select().from(schema.learningUsers)
      .where(eq(schema.learningUsers.id, managedStudentCreated.student.id))).toHaveLength(0)
    expect(await database.select().from(schema.adminAuditEvents)
      .where(eq(schema.adminAuditEvents.action, 'student_account_permanently_deleted'))).toHaveLength(1)
  }, 30_000)
})
