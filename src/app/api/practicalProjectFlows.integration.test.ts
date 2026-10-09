import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { and, eq, inArray } from 'drizzle-orm'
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
let testDirectory: string
const ids = {
  admin: crypto.randomUUID(),
  teacher: crypto.randomUUID(),
  otherTeacher: crypto.randomUUID(),
  student: crypto.randomUUID(),
  otherStudent: crypto.randomUUID(),
}
const originalAuthSecret = process.env.AUTH_SECRET

function request(url: string, body?: unknown, method = 'POST') {
  return new Request(url, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

describe('practical project submission flows', () => {
  beforeAll(async () => {
    process.env.AUTH_SECRET = 'practical-project-test-secret-with-at-least-32-characters'
    testDirectory = await mkdtemp(join(tmpdir(), 'mai-practical-project-'))
    client = createClient({ url: `file:${join(testDirectory, 'flows.db')}` })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })
    state.database = database
    const { hashPassword } = await import('@/lib/learningAuth')
    await database.insert(schema.learningUsers).values([
      { id: ids.admin, name: 'Quản trị viên', username: 'admin.practical', email: 'admin.practical@example.invalid', passwordHash: hashPassword('safe-password'), role: 'admin', status: 'active', passwordVersion: 1, mustChangePassword: 0 },
      { id: ids.teacher, name: 'Cô Mai', username: 'teacher.mai.practical', email: 'teacher.mai.practical@example.invalid', passwordHash: hashPassword('safe-password'), role: 'teacher', status: 'active', passwordVersion: 1, mustChangePassword: 0 },
      { id: ids.otherTeacher, name: 'Thầy Nam', username: 'teacher.nam.practical', email: 'teacher.nam.practical@example.invalid', passwordHash: hashPassword('safe-password'), role: 'teacher', status: 'active', passwordVersion: 1, mustChangePassword: 0 },
      { id: ids.student, name: 'Học sinh An', username: 'student.an.practical', email: 'student.an.practical@example.invalid', passwordHash: hashPassword('safe-password'), role: 'student', status: 'active', passwordVersion: 1, mustChangePassword: 0 },
      { id: ids.otherStudent, name: 'Học sinh Bình', username: 'student.binh.practical', email: 'student.binh.practical@example.invalid', passwordHash: hashPassword('safe-password'), role: 'student', status: 'active', passwordVersion: 1, mustChangePassword: 0 },
    ])
    await database.insert(schema.teacherProfiles).values([
      { userId: ids.teacher, teacherCode: '4381', teacherTitle: 'co', codeStatus: 'active' },
      { userId: ids.otherTeacher, teacherCode: '4382', teacherTitle: 'thay', codeStatus: 'active' },
    ])
    await database.insert(schema.studentProfiles).values([
      { userId: ids.student, teacherId: ids.teacher },
      { userId: ids.otherStudent, teacherId: ids.otherTeacher },
    ])
  })

  afterAll(async () => {
    state.database = null
    state.sessionCookie = undefined
    client.close()
    await rm(testDirectory, { recursive: true, force: true }).catch(() => undefined)
    if (originalAuthSecret === undefined) delete process.env.AUTH_SECRET
    else process.env.AUTH_SECRET = originalAuthSecret
  })

  it('protects private media, supports redo, stale-action conflicts, and failed-upload retention', async () => {
    const { createSessionToken } = await import('@/lib/learningAuth')
    const submissionRoute = await import('@/app/api/practical/submissions/route')
    const retryRoute = await import('@/app/api/practical/submissions/[submissionId]/attempts/route')
    const editMediaRoute = await import('@/app/api/practical/submissions/[submissionId]/edit/route')
    const uploadRoute = await import('@/app/api/practical/uploads/local/route')
    const finalizeRoute = await import('@/app/api/practical/submission-attempts/[attemptId]/finalize/route')
    const detailRoute = await import('@/app/api/practical/submissions/[submissionId]/route')
    const commentRoute = await import('@/app/api/practical/submissions/[submissionId]/comments/route')
    const practicalLessonRoute = await import('@/app/api/practical/lessons/[lessonKey]/route')
    const managementListRoute = await import('@/app/api/management/practical-submissions/route')
    const redoRoute = await import('@/app/api/management/practical-submissions/[submissionId]/request-redo/route')

    const session = (id: string, name: string, username: string, role: 'admin' | 'teacher' | 'student') => createSessionToken({ id, name, username, role, teacherTitle: role === 'teacher' ? 'co' : null, passwordVersion: 1, mustChangePassword: false })
    const studentSession = session(ids.student, 'Học sinh An', 'student.an.practical', 'student')
    const fileBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xd9])
    const payload = {
      activityVersionId: 'cube-creative-build-v1',
      assignmentId: null,
      checklist: { 'three-cubes': true, stable: true, 'visible-geometry': true, explanation: true },
      studentNote: 'Robot ghép từ các khối lập phương của em.',
      assets: [{ name: 'work.jpg', mimeType: 'image/jpeg', byteSize: fileBytes.byteLength, durationSeconds: null }],
    }
    const guideOnlyPayload = {
      ...payload,
      activityVersionId: 'cube-basic-build-v1',
      checklist: { 'equal-faces': true, closed: true, topology: true, formula: true },
    }

    state.sessionCookie = studentSession
    const guideOnlyResponse = await submissionRoute.POST(request('http://test/api/practical/submissions', guideOnlyPayload))
    expect(guideOnlyResponse.status).toBe(409)
    expect(await guideOnlyResponse.json()).toMatchObject({ code: 'PRACTICAL_ACTIVITY_NOT_SUBMITTABLE' })

    async function uploadAndFinalize(endpoint: 'initial' | 'retry', submissionId?: string, sessionCookie = studentSession) {
      state.sessionCookie = sessionCookie
      const response = endpoint === 'initial'
        ? await submissionRoute.POST(request('http://test/api/practical/submissions', payload))
        : await retryRoute.POST(request(`http://test/api/practical/submissions/${submissionId}/attempts`, payload), { params: Promise.resolve({ submissionId: submissionId! }) })
      expect(response.status).toBe(201)
      const prepared = await response.json() as { submissionId: string; attemptId: string; uploadIntents: Array<{ url: string; headers: Record<string, string> }> }
      const uploadUrl = new URL(prepared.uploadIntents[0]!.url, 'http://test').toString()
      expect((await uploadRoute.PUT(new Request(uploadUrl, { method: 'PUT', headers: prepared.uploadIntents[0]!.headers, body: fileBytes }))).status).toBe(204)
      expect((await finalizeRoute.POST(request(`http://test/api/practical/submission-attempts/${prepared.attemptId}/finalize`), { params: Promise.resolve({ attemptId: prepared.attemptId }) })).status).toBe(200)
      return prepared
    }

    const first = await uploadAndFinalize('initial')

    const secondPost = await uploadAndFinalize('initial')
    expect(secondPost.submissionId).not.toBe(first.submissionId)

    const otherStudentSession = session(ids.otherStudent, 'Học sinh Bình', 'student.binh.practical', 'student')
    const otherStudentPost = await uploadAndFinalize('initial', undefined, otherStudentSession)
    state.sessionCookie = studentSession
    const studentLesson = await practicalLessonRoute.GET(new Request('http://test/api/practical/lessons/cube'), { params: Promise.resolve({ lessonKey: 'cube' }) })
    expect(studentLesson.status).toBe(200)
    const studentLessonData = await studentLesson.json() as { activities: Array<{ activityKey: string; submissions: Array<{ id: string; authorName: string; canEdit: boolean }> }> }
    const creativeFeed = studentLessonData.activities.find((activity) => activity.activityKey === 'creative_build')?.submissions ?? []
    expect(creativeFeed).toHaveLength(3)
    expect(creativeFeed.map((post) => post.id)).toEqual([first.submissionId, secondPost.submissionId, otherStudentPost.submissionId])
    expect(creativeFeed.filter((post) => post.canEdit)).toHaveLength(2)

    const crossStudentCommentResponse = await commentRoute.POST(request(`http://test/api/practical/submissions/${otherStudentPost.submissionId}/comments`, { attemptId: otherStudentPost.attemptId, body: 'Sản phẩm của bạn rất sáng tạo.' }), { params: Promise.resolve({ submissionId: otherStudentPost.submissionId }) })
    expect(crossStudentCommentResponse.status).toBe(201)

    const commentResponse = await commentRoute.POST(request(`http://test/api/practical/submissions/${first.submissionId}/comments`, { attemptId: first.attemptId, body: 'Em đã đo lại đủ ba kích thước.' }), { params: Promise.resolve({ submissionId: first.submissionId }) })
    expect(commentResponse.status).toBe(201)
    expect((await database.select({ status: schema.practicalSubmissions.status }).from(schema.practicalSubmissions).where(eq(schema.practicalSubmissions.id, first.submissionId)))[0]?.status).toBe('submitted')

    state.sessionCookie = session(ids.otherStudent, 'Học sinh Bình', 'student.binh.practical', 'student')
    expect((await detailRoute.GET(request(`http://test/api/practical/submissions/${first.submissionId}`, undefined, 'GET'), { params: Promise.resolve({ submissionId: first.submissionId }) })).status).toBe(200)
    expect((await detailRoute.PATCH(request(`http://test/api/practical/submissions/${first.submissionId}`, { note: 'Không phải bài của em.' }), { params: Promise.resolve({ submissionId: first.submissionId }) })).status).toBe(404)
    expect((await detailRoute.DELETE(request(`http://test/api/practical/submissions/${first.submissionId}`, undefined, 'DELETE'), { params: Promise.resolve({ submissionId: first.submissionId }) })).status).toBe(404)
    expect((await editMediaRoute.POST(request(`http://test/api/practical/submissions/${first.submissionId}/edit`, payload), { params: Promise.resolve({ submissionId: first.submissionId }) })).status).toBe(404)

    state.sessionCookie = session(ids.otherTeacher, 'Thầy Nam', 'teacher.nam.practical', 'teacher')
    expect((await detailRoute.GET(request(`http://test/api/practical/submissions/${first.submissionId}`, undefined, 'GET'), { params: Promise.resolve({ submissionId: first.submissionId }) })).status).toBe(404)
    expect((await managementListRoute.GET()).status).toBe(200)
    expect((await (await managementListRoute.GET()).json() as { submissions: unknown[] }).submissions).toHaveLength(1)

    state.sessionCookie = session(ids.admin, 'Quản trị viên', 'admin.practical', 'admin')
    const adminList = await managementListRoute.GET()
    expect(adminList.status).toBe(200)
    const adminSubmissions = (await adminList.json() as { submissions: Array<{ lessonKey: string; activityKey: string }> }).submissions
    expect(adminSubmissions).toHaveLength(3)
    expect(adminSubmissions).toEqual(expect.arrayContaining([
      expect.objectContaining({ lessonKey: 'cube', activityKey: 'creative_build' }),
    ]))
    expect((await detailRoute.GET(request(`http://test/api/practical/submissions/${first.submissionId}`, undefined, 'GET'), { params: Promise.resolve({ submissionId: first.submissionId }) })).status).toBe(200)
    expect((await database.select({ viewedAt: schema.practicalSubmissionAttempts.teacherViewedAt }).from(schema.practicalSubmissionAttempts).where(eq(schema.practicalSubmissionAttempts.id, first.attemptId)))[0]?.viewedAt).toBeNull()

    state.sessionCookie = session(ids.teacher, 'Cô Mai', 'teacher.mai.practical', 'teacher')
    const teacherLesson = await practicalLessonRoute.GET(new Request('http://test/api/practical/lessons/cube'), { params: Promise.resolve({ lessonKey: 'cube' }) })
    const teacherLessonData = await teacherLesson.json() as { canComment: boolean; activities: Array<{ activityKey: string; submissions: Array<{ id: string; canEdit: boolean }> }> }
    expect(teacherLessonData.canComment).toBe(true)
    expect(teacherLessonData.activities.find((activity) => activity.activityKey === 'creative_build')?.submissions.map((post) => post.id)).toEqual([first.submissionId, secondPost.submissionId])
    expect(teacherLessonData.activities.find((activity) => activity.activityKey === 'creative_build')?.submissions.every((post) => !post.canEdit)).toBe(true)
    expect((await detailRoute.GET(request(`http://test/api/practical/submissions/${first.submissionId}`, undefined, 'GET'), { params: Promise.resolve({ submissionId: first.submissionId }) })).status).toBe(200)
    expect((await database.select({ viewedAt: schema.practicalSubmissionAttempts.teacherViewedAt }).from(schema.practicalSubmissionAttempts).where(eq(schema.practicalSubmissionAttempts.id, first.attemptId)))[0]?.viewedAt).not.toBeNull()
    expect((await redoRoute.POST(request(`http://test/api/management/practical-submissions/${first.submissionId}/request-redo`, { expectedAttemptId: first.attemptId, reason: '' }), { params: Promise.resolve({ submissionId: first.submissionId }) })).status).toBe(400)
    expect((await redoRoute.POST(request(`http://test/api/management/practical-submissions/${first.submissionId}/request-redo`, { expectedAttemptId: first.attemptId, reason: 'Em dán lại mặt bên cho kín nhé.' }), { params: Promise.resolve({ submissionId: first.submissionId }) })).status).toBe(200)

    const second = await uploadAndFinalize('retry', first.submissionId)
    state.sessionCookie = session(ids.teacher, 'Cô Mai', 'teacher.mai.practical', 'teacher')
    expect((await redoRoute.POST(request(`http://test/api/management/practical-submissions/${first.submissionId}/request-redo`, { expectedAttemptId: first.attemptId, reason: 'Thao tác cũ không còn hợp lệ.' }), { params: Promise.resolve({ submissionId: first.submissionId }) })).status).toBe(409)
    expect((await redoRoute.POST(request(`http://test/api/management/practical-submissions/${first.submissionId}/request-redo`, { expectedAttemptId: second.attemptId, reason: 'Chụp thêm một góc nhìn rõ mặt đáy.' }), { params: Promise.resolve({ submissionId: first.submissionId }) })).status).toBe(200)

    state.sessionCookie = studentSession
    const thirdStart = await retryRoute.POST(request(`http://test/api/practical/submissions/${first.submissionId}/attempts`, payload), { params: Promise.resolve({ submissionId: first.submissionId }) })
    expect(thirdStart.status).toBe(201)
    const third = await thirdStart.json() as { attemptId: string }
    expect((await finalizeRoute.POST(request(`http://test/api/practical/submission-attempts/${third.attemptId}/finalize`), { params: Promise.resolve({ attemptId: third.attemptId }) })).status).toBe(422)

    const retained = await database.select({ id: schema.practicalSubmissionAttempts.id, status: schema.practicalSubmissionAttempts.status })
      .from(schema.practicalSubmissionAttempts)
      .where(and(
        eq(schema.practicalSubmissionAttempts.submissionId, first.submissionId),
        inArray(schema.practicalSubmissionAttempts.id, [first.attemptId, second.attemptId]),
      ))
    expect(retained).toHaveLength(2)
    expect(retained.every((attempt) => attempt.status === 'redo_requested')).toBe(true)

    const editResponse = await detailRoute.PATCH(request(`http://test/api/practical/submissions/${secondPost.submissionId}`, { note: 'Em đã chỉnh lại phần giới thiệu sản phẩm.' }), { params: Promise.resolve({ submissionId: secondPost.submissionId }) })
    expect(editResponse.status).toBe(200)
    expect((await commentRoute.POST(request(`http://test/api/practical/submissions/${secondPost.submissionId}/comments`, { attemptId: secondPost.attemptId, body: 'Em thích ý tưởng này.' }), { params: Promise.resolve({ submissionId: secondPost.submissionId }) })).status).toBe(201)
    const mediaEditResponse = await editMediaRoute.POST(request(`http://test/api/practical/submissions/${secondPost.submissionId}/edit`, { ...payload, studentNote: 'Ảnh mới của em.' }), { params: Promise.resolve({ submissionId: secondPost.submissionId }) })
    expect(mediaEditResponse.status).toBe(201)
    const mediaEdit = await mediaEditResponse.json() as { submissionId: string; attemptId: string; uploadIntents: Array<{ url: string; headers: Record<string, string> }> }
    expect(mediaEdit.submissionId).toBe(secondPost.submissionId)
    const mediaEditUploadUrl = new URL(mediaEdit.uploadIntents[0]!.url, 'http://test').toString()
    expect((await uploadRoute.PUT(new Request(mediaEditUploadUrl, { method: 'PUT', headers: mediaEdit.uploadIntents[0]!.headers, body: fileBytes }))).status).toBe(204)
    expect((await finalizeRoute.POST(request(`http://test/api/practical/submission-attempts/${mediaEdit.attemptId}/finalize`), { params: Promise.resolve({ attemptId: mediaEdit.attemptId }) })).status).toBe(200)
    const editedDetail = await detailRoute.GET(request(`http://test/api/practical/submissions/${secondPost.submissionId}`, undefined, 'GET'), { params: Promise.resolve({ submissionId: secondPost.submissionId }) })
    const editedData = await editedDetail.json() as { attempts: Array<{ studentNote: string }>; comments: Array<{ body: string }> }
    expect(editedData.attempts[0]?.studentNote).toBe('Ảnh mới của em.')
    expect(editedData.comments.some((comment) => comment.body === 'Em thích ý tưởng này.')).toBe(true)
    const secondMediaEditResponse = await editMediaRoute.POST(request(`http://test/api/practical/submissions/${secondPost.submissionId}/edit`, { ...payload, studentNote: 'Ảnh cuối của em.' }), { params: Promise.resolve({ submissionId: secondPost.submissionId }) })
    expect(secondMediaEditResponse.status).toBe(201)
    const secondMediaEdit = await secondMediaEditResponse.json() as { attemptId: string; uploadIntents: Array<{ url: string; headers: Record<string, string> }> }
    const secondMediaEditUploadUrl = new URL(secondMediaEdit.uploadIntents[0]!.url, 'http://test').toString()
    expect((await uploadRoute.PUT(new Request(secondMediaEditUploadUrl, { method: 'PUT', headers: secondMediaEdit.uploadIntents[0]!.headers, body: fileBytes }))).status).toBe(204)
    expect((await finalizeRoute.POST(request(`http://test/api/practical/submission-attempts/${secondMediaEdit.attemptId}/finalize`), { params: Promise.resolve({ attemptId: secondMediaEdit.attemptId }) })).status).toBe(200)
    const finalEditedDetail = await detailRoute.GET(request(`http://test/api/practical/submissions/${secondPost.submissionId}`, undefined, 'GET'), { params: Promise.resolve({ submissionId: secondPost.submissionId }) })
    const finalEditedData = await finalEditedDetail.json() as { comments: Array<{ body: string }> }
    expect(finalEditedData.comments.some((comment) => comment.body === 'Em thích ý tưởng này.')).toBe(true)
    const deleteResponse = await detailRoute.DELETE(request(`http://test/api/practical/submissions/${secondPost.submissionId}`, undefined, 'DELETE'), { params: Promise.resolve({ submissionId: secondPost.submissionId }) })
    expect(deleteResponse.status).toBe(200)
    const remainingStudentLesson = await practicalLessonRoute.GET(new Request('http://test/api/practical/lessons/cube'), { params: Promise.resolve({ lessonKey: 'cube' }) })
    const remainingLessonData = await remainingStudentLesson.json() as { activities: Array<{ activityKey: string; submissions: Array<{ id: string }> }> }
    expect(remainingLessonData.activities.find((activity) => activity.activityKey === 'creative_build')?.submissions.map((post) => post.id)).toEqual([first.submissionId, otherStudentPost.submissionId])
  })
})
