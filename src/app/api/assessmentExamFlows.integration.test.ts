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
let testDirectory: string
const originalAuthSecret = process.env.AUTH_SECRET
const originalAppMode = process.env.NEXT_PUBLIC_APP_MODE

function jsonRequest(url: string, body?: unknown, method = 'POST') {
  return new Request(url, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

describe('self-practice and classroom exam flows', () => {
  const teacherId = crypto.randomUUID()
  const studentId = crypto.randomUUID()
  const otherTeacherId = crypto.randomUUID()
  const otherStudentId = crypto.randomUUID()
  const yearId = crypto.randomUUID()
  const classroomId = crypto.randomUUID()

  beforeAll(async () => {
    process.env.AUTH_SECRET = 'assessment-exam-flow-secret-with-at-least-32-characters'
    process.env.NEXT_PUBLIC_APP_MODE = 'development'
    testDirectory = await mkdtemp(join(tmpdir(), 'mai-assessment-exams-'))
    client = createClient({ url: `file:${join(testDirectory, 'flows.db')}` })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })
    state.database = database
    const { hashPassword } = await import('@/lib/learningAuth')
    const now = Math.floor(Date.now() / 1000)
    await database.insert(schema.learningUsers).values([
      { id: teacherId, name: 'Cô Mai kiểm thử', username: 'teacher.exam', email: 'teacher.exam@example.invalid', passwordHash: hashPassword('teacher-exam-password'), role: 'teacher' },
      { id: studentId, name: 'Học sinh kiểm thử', username: 'student.exam', email: 'student.exam@example.invalid', passwordHash: hashPassword('student-exam-password'), role: 'student' },
      { id: otherTeacherId, name: 'Giáo viên khác', username: 'other.teacher.exam', email: 'other.teacher.exam@example.invalid', passwordHash: hashPassword('teacher-exam-password'), role: 'teacher' },
      { id: otherStudentId, name: 'Học sinh ngoài lớp', username: 'other.student.exam', email: 'other.student.exam@example.invalid', passwordHash: hashPassword('student-exam-password'), role: 'student' },
    ])
    await database.insert(schema.teacherProfiles).values({ userId: teacherId, teacherCode: '3272', teacherTitle: 'co' })
    await database.insert(schema.studentProfiles).values([{ userId: studentId, teacherId }, { userId: otherStudentId, teacherId: otherTeacherId }])
    await database.insert(schema.academicYears).values({ id: yearId, label: '2026-2027 exam test', startAt: now - 86_400, endAt: now + 31_536_000, status: 'active', registrationOpen: 1, createdBy: teacherId })
    await database.insert(schema.classrooms).values({ id: classroomId, teacherId, currentTeacherId: teacherId, name: '7A exam test', normalizedName: '7a exam test', joinCode: 'EXAM01', academicYearId: yearId, gradeLevel: 7, status: 'active', enrollmentOpen: 1, createdBy: teacherId })
    await database.insert(schema.classroomMemberships).values({ id: crypto.randomUUID(), classroomId, studentId, academicYearId: yearId, isPrimary: 1, status: 'active', joinedAt: now, membershipSource: 'admin_assignment', addedBy: teacherId })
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

  it('resumes self-practice and keeps one active draft', async () => {
    const loginRoute = await import('@/app/api/auth/login/route')
    const sessionsRoute = await import('@/app/api/student/assessment-sessions/route')
    const sessionRoute = await import('@/app/api/student/assessment-sessions/[sessionId]/route')
    expect((await loginRoute.POST(jsonRequest('http://test/api/auth/login', { identifier: 'student.exam', password: 'student-exam-password' }))).status).toBe(200)
    const first = await sessionsRoute.POST(jsonRequest('http://test/api/student/assessment-sessions', { shapeKey: 'cube', source: 'self_practice', blueprint: 'self-practice-standard-10-v1' }))
    expect(first.status).toBe(201)
    const firstPayload = await first.json() as { session: { id: string; questions: Array<{ id: string }> } }
    expect(firstPayload.session.questions).toHaveLength(10)
    const questionId = firstPayload.session.questions[0]!.id
    const saved = await sessionRoute.PUT(jsonRequest('http://test/api/student/assessment-sessions/session', { answers: { [questionId]: 'A' }, currentQuestionId: questionId, revision: 0 }, 'PUT'), { params: Promise.resolve({ sessionId: firstPayload.session.id }) })
    expect(saved.status).toBe(200)
    const resumed = await sessionsRoute.POST(jsonRequest('http://test/api/student/assessment-sessions', { shapeKey: 'cube', source: 'self_practice', blueprint: 'self-practice-standard-10-v1' }))
    expect(resumed.status).toBe(200)
    await expect(resumed.json()).resolves.toMatchObject({ session: { id: firstPayload.session.id, draft: { answers: { [questionId]: 'A' }, revision: 1 } }, resumed: true })
  })

  it('runs an exam, hides the score, then releases the full review', async () => {
    const loginRoute = await import('@/app/api/auth/login/route')
    const managementExamsRoute = await import('@/app/api/management/classrooms/[classroomId]/exams/route')
    const previewRoute = await import('@/app/api/management/classrooms/[classroomId]/exams/preview/route')
    const detailRoute = await import('@/app/api/management/classrooms/[classroomId]/exams/[examId]/route')
    const managementExamSummariesRoute = await import('@/app/api/management/exams/route')
    const managementOverviewRoute = await import('@/app/api/management/overview/route')
    const publishRoute = await import('@/app/api/management/classrooms/[classroomId]/exams/[examId]/publish-results/route')
    const studentExamsRoute = await import('@/app/api/student/exams/route')
    const startRoute = await import('@/app/api/student/exams/[examId]/start/route')
    const sessionRoute = await import('@/app/api/student/assessment-sessions/[sessionId]/route')
    const submissionsRoute = await import('@/app/api/student/submissions/route')
    const resultRoute = await import('@/app/api/student/exams/[examId]/route')
    const now = Math.floor(Date.now() / 1000)

    state.sessionCookie = undefined
    expect((await loginRoute.POST(jsonRequest('http://test/api/auth/login', { identifier: 'teacher.exam', password: 'teacher-exam-password' }))).status).toBe(200)
    const examConfig = {
      title: 'Kiểm tra hình lập phương',
      instructions: 'Đọc kỹ từng câu.',
      shapeKeys: ['cube', 'rectangular_prism'],
      questionCount: 15,
      openAt: now - 5,
      closeAt: now + 600,
      durationMinutes: 10,
      resultDetailLevel: 'full_review',
    }
    const context = { params: Promise.resolve({ classroomId }) }
    const preview = await previewRoute.POST(jsonRequest('http://test/api/management/classrooms/classroom/exams/preview', examConfig), context)
    expect(preview.status).toBe(200)
    const previewPayload = await preview.json() as { questions: Array<{ id: string; options?: string[]; answer: string }>; previewToken: string }
    expect(previewPayload.questions).toHaveLength(15)
    expect((await managementExamsRoute.POST(jsonRequest('http://test/api/management/classrooms/classroom/exams', examConfig), context))?.status).toBe(409)
    expect((await managementExamsRoute.POST(jsonRequest('http://test/api/management/classrooms/classroom/exams', { ...examConfig, questionCount: 14, previewToken: previewPayload.previewToken }), context))?.status).toBe(409)
    const created = await managementExamsRoute.POST(jsonRequest('http://test/api/management/classrooms/classroom/exams', { ...examConfig, previewToken: previewPayload.previewToken }), context)
    if (!created) throw new Error('Exam creation route did not return a response.')
    expect(created.status).toBe(201)
    const { exam } = await created.json() as { exam: { id: string; shapeKeys: string[]; questionCount: number } }
    expect(exam).toMatchObject({ shapeKeys: ['cube', 'rectangular_prism'], questionCount: 15 })
    const detail = await detailRoute.GET(jsonRequest('http://test/detail', undefined, 'GET'), { params: Promise.resolve({ classroomId, examId: exam.id }) })
    const detailPayload = await detail.json() as { questions: Array<{ id: string; options?: string[]; answer: string }> }
    expect(detailPayload.questions).toEqual(previewPayload.questions)
    const teacherExamSummaries = await managementExamSummariesRoute.GET()
    expect(teacherExamSummaries.status).toBe(200)
    expect((await teacherExamSummaries.json() as { exams: Array<{ id: string; classroomId: string; classroomName: string }> }).exams)
      .toEqual(expect.arrayContaining([expect.objectContaining({ id: exam.id, classroomId, classroomName: '7A exam test' })]))

    state.sessionCookie = undefined
    expect((await loginRoute.POST(jsonRequest('http://test/api/auth/login', { identifier: 'student.exam', password: 'student-exam-password' }))).status).toBe(200)
    expect((await previewRoute.POST(jsonRequest('http://test/api/management/classrooms/classroom/exams/preview', examConfig), context)).status).toBe(403)
    expect((await detailRoute.GET(jsonRequest('http://test/detail', undefined, 'GET'), { params: Promise.resolve({ classroomId, examId: exam.id }) })).status).toBe(403)
    const listing = await studentExamsRoute.GET()
    expect(listing.status).toBe(200)
    expect((await managementExamSummariesRoute.GET()).status).toBe(403)
    expect((await listing.json() as { exams: Array<{ id: string; status: string }> }).exams).toEqual(expect.arrayContaining([expect.objectContaining({ id: exam.id, status: 'open' })]))
    state.sessionCookie = undefined
    expect((await loginRoute.POST(jsonRequest('http://test/api/auth/login', { identifier: 'other.student.exam', password: 'student-exam-password' }))).status).toBe(200)
    const otherListing = await studentExamsRoute.GET()
    expect((await otherListing.json() as { exams: Array<{ id: string }> }).exams).toEqual(expect.arrayContaining([expect.objectContaining({ id: exam.id })]))
    expect((await startRoute.POST(jsonRequest(`http://test/api/student/exams/${exam.id}/start`), { params: Promise.resolve({ examId: exam.id }) })).status).toBe(201)
    state.sessionCookie = undefined
    expect((await loginRoute.POST(jsonRequest('http://test/api/auth/login', { identifier: 'student.exam', password: 'student-exam-password' }))).status).toBe(200)
    const started = await startRoute.POST(jsonRequest(`http://test/api/student/exams/${exam.id}/start`), { params: Promise.resolve({ examId: exam.id }) })
    expect(started.status).toBe(201)
    const startedPayload = await started.json() as { session: { id: string; questions: Array<{ id: string; options?: string[] }> } }
    expect(startedPayload.session.questions).toHaveLength(15)
    expect(startedPayload.session.questions.map((question) => ({ id: question.id, options: question.options }))).toEqual(previewPayload.questions.map((question) => ({ id: question.id, options: question.options })))
    expect(startedPayload.session.questions[0]).not.toHaveProperty('answer')
    const answers = Object.fromEntries(startedPayload.session.questions.map((question) => [question.id, question.options?.[0] ?? '']))
    expect((await sessionRoute.PUT(jsonRequest('http://test/api/student/assessment-sessions/session', { answers, currentQuestionId: startedPayload.session.questions.at(-1)!.id, revision: 0 }, 'PUT'), { params: Promise.resolve({ sessionId: startedPayload.session.id }) })).status).toBe(200)
    const submitted = await submissionsRoute.POST(jsonRequest('http://test/api/student/submissions', { sessionId: startedPayload.session.id, answers, selfAssessment: null }))
    expect(submitted.status).toBe(200)
    await expect(submitted.json()).resolves.toMatchObject({ result: null, resultPending: true })
    const hiddenListing = await studentExamsRoute.GET()
    const hiddenExam = (await hiddenListing.json() as { exams: Array<{ id: string; submission: { score: number | null } | null }> }).exams.find((item) => item.id === exam.id)
    expect(hiddenExam?.submission?.score).toBeNull()

    await database.update(schema.classroomExams).set({ closeAt: now - 1, status: 'closed', closedAt: now }).where(eq(schema.classroomExams.id, exam.id))
    state.sessionCookie = undefined
    expect((await loginRoute.POST(jsonRequest('http://test/api/auth/login', { identifier: 'teacher.exam', password: 'teacher-exam-password' }))).status).toBe(200)
    const managementOverview = await managementOverviewRoute.GET()
    expect(managementOverview.status).toBe(200)
    const managementOverviewPayload = await managementOverview.json() as { overview: { classrooms: Array<{ id: string; name: string; currentTeacherId: string | null }>; deployedExamCount: number; students: Array<{ id: string; completedQuizCount: number; averageScore10: number | null; completedExamCount: number; examAverageScore10: number | null }> } }
    expect(managementOverviewPayload.overview.classrooms).toEqual(expect.arrayContaining([expect.objectContaining({ id: classroomId, name: '7A exam test', currentTeacherId: teacherId })]))
    expect(managementOverviewPayload.overview.deployedExamCount).toBe(1)
    expect(managementOverviewPayload.overview.students)
      .toEqual(expect.arrayContaining([expect.objectContaining({ id: studentId, completedQuizCount: 0, averageScore10: null, completedExamCount: 1, examAverageScore10: expect.any(Number) })]))
    expect((await publishRoute.POST(jsonRequest('http://test/api/publish'), { params: Promise.resolve({ classroomId, examId: exam.id }) })).status).toBe(200)

    state.sessionCookie = undefined
    expect((await loginRoute.POST(jsonRequest('http://test/api/auth/login', { identifier: 'student.exam', password: 'student-exam-password' }))).status).toBe(200)
    const releasedListing = await studentExamsRoute.GET()
    const releasedExam = (await releasedListing.json() as { exams: Array<{ id: string; submission: { score: number | null } | null }> }).exams.find((item) => item.id === exam.id)
    expect(releasedExam?.submission?.score).toEqual(expect.any(Number))
    const result = await resultRoute.GET(jsonRequest(`http://test/api/student/exams/${exam.id}`, undefined, 'GET'), { params: Promise.resolve({ examId: exam.id }) })
    expect(result.status).toBe(200)
    await expect(result.json()).resolves.toMatchObject({ detailLevel: 'full_review', questions: expect.arrayContaining([expect.objectContaining({ id: expect.any(String) })]), feedback: expect.any(Array) })
  })

  it('freezes selected teacher questions in the published exam and rejects foreign questions', async () => {
    const loginRoute = await import('@/app/api/auth/login/route')
    const managementExamsRoute = await import('@/app/api/management/classrooms/[classroomId]/exams/route')
    const previewRoute = await import('@/app/api/management/classrooms/[classroomId]/exams/preview/route')
    const detailRoute = await import('@/app/api/management/classrooms/[classroomId]/exams/[examId]/route')
    const ownId = crypto.randomUUID()
    const foreignId = crypto.randomUUID()
    await database.insert(schema.teacherExercises).values([
      { id: ownId, teacherId, shapeKey: 'cube', title: 'Câu riêng', questionType: 'choice', prompt: 'Câu riêng của giáo viên?', options: JSON.stringify(['Đúng', 'Sai', 'Khác', 'Không']), answer: 'Đúng', topic: 'custom', explanation: 'Đây là đáp án đúng.', practiceTopicCode: 'fundamentals' },
      { id: foreignId, teacherId: otherTeacherId, shapeKey: 'cube', title: 'Câu ngoài lớp', questionType: 'choice', prompt: 'Câu ngoài lớp?', options: JSON.stringify(['A', 'B', 'C', 'D']), answer: 'A', topic: 'custom' },
    ])
    state.sessionCookie = undefined
    expect((await loginRoute.POST(jsonRequest('http://test/api/auth/login', { identifier: 'teacher.exam', password: 'teacher-exam-password' }))).status).toBe(200)
    const now = Math.floor(Date.now() / 1000)
    const config = { title: 'Đề có câu riêng', shapeKeys: ['cube'], questionCount: 5, personalQuestionIds: [ownId], openAt: now + 300, closeAt: now + 3600, durationMinutes: 20, resultDetailLevel: 'full_review' }
    const context = { params: Promise.resolve({ classroomId }) }
    const foreignPreview = await previewRoute.POST(jsonRequest('http://test/preview', { ...config, personalQuestionIds: [foreignId] }), context)
    expect(foreignPreview.status).toBe(422)
    const preview = await previewRoute.POST(jsonRequest('http://test/preview', config), context)
    expect(preview.status).toBe(200)
    const data = await preview.json() as { questions: Array<{ id: string; prompt: string }>; previewToken: string }
    expect(data.questions).toHaveLength(5)
    expect(data.questions.some((item) => item.id === `teacher-${ownId}`)).toBe(true)
    const created = await managementExamsRoute.POST(jsonRequest('http://test/exams', { ...config, previewToken: data.previewToken }), context)
    expect(created?.status).toBe(201)
    const examId = ((await created?.json()) as { exam: { id: string } }).exam.id
    await database.update(schema.teacherExercises).set({ prompt: 'Câu đã sửa sau khi giao đề' }).where(eq(schema.teacherExercises.id, ownId))
    const detail = await detailRoute.GET(jsonRequest('http://test/detail', undefined, 'GET'), { params: Promise.resolve({ classroomId, examId }) })
    const published = await detail.json() as { questions: Array<{ id: string; prompt: string }> }
    expect(published.questions.find((item) => item.id === `teacher-${ownId}`)?.prompt).toBe('Câu riêng của giáo viên?')
    state.sessionCookie = undefined
    expect((await loginRoute.POST(jsonRequest('http://test/api/auth/login', { identifier: 'student.exam', password: 'student-exam-password' }))).status).toBe(200)
  })

  it('starts and grades a partial self-practice set by source type and form', async () => {
    const sessionsRoute = await import('@/app/api/student/assessment-sessions/route')
    const abandonRoute = await import('@/app/api/student/assessment-sessions/[sessionId]/abandon/route')
    const practiceRoute = await import('@/app/api/student/practice/route')
    const submissionsRoute = await import('@/app/api/student/submissions/route')
    const [active] = await database.select({ id: schema.assessmentSessions.id }).from(schema.assessmentSessions)
      .where(eq(schema.assessmentSessions.source, 'self_practice'))
    expect(active).toBeDefined()
    expect((await abandonRoute.POST(jsonRequest('http://test/abandon'), { params: Promise.resolve({ sessionId: active!.id }) })).status).toBe(200)

    const response = await sessionsRoute.POST(jsonRequest('http://test/api/student/assessment-sessions', {
      shapeKey: 'sphere', source: 'self_practice', blueprint: 'self-practice-standard-10-v1',
      teacherLevel: 'nhận biết', teacherCategory: 'elements',
    }))
    expect(response.status).toBe(201)
    const payload = await response.json() as { session: { id: string; questions: Array<{ id: string; options: string[] }> } }
    expect(payload.session.questions).toHaveLength(10)
    expect(payload.session.questions.every((question) => question.id.startsWith('teacher-20261028-sphere-'))).toBe(true)
    const catalog = await practiceRoute.GET()
    expect((await catalog.json() as { activeSession: { questionCount: number } }).activeSession.questionCount).toBe(10)

    const { TEACHER_DOCX_APPROVED_QUESTIONS } = await import('@/modules/assessment/domain/teacherDocxApprovedBank')
    const reviewedAnswers = new Map(TEACHER_DOCX_APPROVED_QUESTIONS.map((question) => [question.id, question.answer]))
    const answers = Object.fromEntries(payload.session.questions.map((question) => [question.id,
      reviewedAnswers.get(question.id)]))
    const submitted = await submissionsRoute.POST(jsonRequest('http://test/api/student/submissions', {
      sessionId: payload.session.id, answers, selfAssessment: null,
    }))
    expect(submitted.status).toBe(200)
    await expect(submitted.json()).resolves.toMatchObject({ result: { total: 10, score: 10 } })
  })
})
