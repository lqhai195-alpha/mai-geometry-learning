import { mkdtemp, readFile, rm } from 'node:fs/promises'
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
  classmate: crypto.randomUUID(),
  classroom: crypto.randomUUID(),
  otherClassroom: crypto.randomUUID(),
  academicYear: crypto.randomUUID(),
}
const originalAuthSecret = process.env.AUTH_SECRET
const originalMediaDirectory = process.env.LOCAL_MEDIA_DIR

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
    process.env.LOCAL_MEDIA_DIR = join(testDirectory, 'media')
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
      { id: ids.classmate, name: 'Học sinh Chi', username: 'student.chi.practical', email: 'student.chi.practical@example.invalid', passwordHash: hashPassword('safe-password'), role: 'student', status: 'active', passwordVersion: 1, mustChangePassword: 0 },
    ])
    await database.insert(schema.teacherProfiles).values([
      { userId: ids.teacher, teacherCode: '4381', teacherTitle: 'co', codeStatus: 'active' },
      { userId: ids.otherTeacher, teacherCode: '4382', teacherTitle: 'thay', codeStatus: 'active' },
    ])
    await database.insert(schema.studentProfiles).values([
      { userId: ids.student, teacherId: ids.teacher },
      { userId: ids.otherStudent, teacherId: ids.otherTeacher },
      { userId: ids.classmate, teacherId: ids.teacher },
    ])
    await database.insert(schema.academicYears).values({ id: ids.academicYear, label: '2026-2027', startAt: 1, endAt: 9999999999, status: 'active', createdBy: ids.admin })
    await database.insert(schema.classrooms).values([
      { id: ids.classroom, teacherId: ids.teacher, currentTeacherId: ids.teacher, academicYearId: ids.academicYear, name: '7A', status: 'active' },
      { id: ids.otherClassroom, teacherId: ids.otherTeacher, currentTeacherId: ids.otherTeacher, academicYearId: ids.academicYear, name: '7B', status: 'active' },
    ])
    await database.insert(schema.classroomMemberships).values([
      { id: crypto.randomUUID(), classroomId: ids.classroom, studentId: ids.student, academicYearId: ids.academicYear, status: 'active', joinedAt: 1, membershipSource: 'teacher_assignment' },
      { id: crypto.randomUUID(), classroomId: ids.classroom, studentId: ids.classmate, academicYearId: ids.academicYear, status: 'active', joinedAt: 1, membershipSource: 'teacher_assignment' },
      { id: crypto.randomUUID(), classroomId: ids.otherClassroom, studentId: ids.otherStudent, academicYearId: ids.academicYear, status: 'active', joinedAt: 1, membershipSource: 'teacher_assignment' },
    ])
  })

  afterAll(async () => {
    state.database = null
    state.sessionCookie = undefined
    client.close()
    await rm(testDirectory, { recursive: true, force: true }).catch(() => undefined)
    if (originalAuthSecret === undefined) delete process.env.AUTH_SECRET
    else process.env.AUTH_SECRET = originalAuthSecret
    if (originalMediaDirectory === undefined) delete process.env.LOCAL_MEDIA_DIR
    else process.env.LOCAL_MEDIA_DIR = originalMediaDirectory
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
    const firstDetail = await detailRoute.GET(request(`http://test/api/practical/submissions/${first.submissionId}`, undefined, 'GET'), { params: Promise.resolve({ submissionId: first.submissionId }) })
    const firstData = await firstDetail.json() as { assets: Array<{ url: string; expiresAt: number }> }
    expect(firstData.assets[0]?.expiresAt).toBeGreaterThan(Math.floor(Date.now() / 1000) + 50 * 60)
    const inlineImage = await uploadRoute.GET(new Request(new URL(firstData.assets[0]!.url, 'http://test')))
    expect(inlineImage.headers.get('content-type')).toBe('image/jpeg')
    expect(new Uint8Array(await inlineImage.arrayBuffer())).toEqual(fileBytes)

    const secondPost = await uploadAndFinalize('initial')
    expect(secondPost.submissionId).not.toBe(first.submissionId)

    const otherStudentSession = session(ids.otherStudent, 'Học sinh Bình', 'student.binh.practical', 'student')
    const otherStudentPost = await uploadAndFinalize('initial', undefined, otherStudentSession)
    state.sessionCookie = studentSession
    const studentLesson = await practicalLessonRoute.GET(new Request('http://test/api/practical/lessons/cube'), { params: Promise.resolve({ lessonKey: 'cube' }) })
    expect(studentLesson.status).toBe(200)
    const studentLessonData = await studentLesson.json() as { activities: Array<{ activityKey: string; submissions: Array<{ id: string; authorName: string; canEdit: boolean }> }> }
    const creativeFeed = studentLessonData.activities.find((activity) => activity.activityKey === 'creative_build')?.submissions ?? []
    expect(creativeFeed).toHaveLength(2)
    expect(creativeFeed.map((post) => post.id)).toEqual([first.submissionId, secondPost.submissionId])
    expect(creativeFeed.filter((post) => post.canEdit)).toHaveLength(2)

    await database.update(schema.practicalSubmissions).set({ contextKey: 'assignment:another-class' })
      .where(eq(schema.practicalSubmissions.id, otherStudentPost.submissionId))
    const sharedLesson = await practicalLessonRoute.GET(new Request('http://test/api/practical/lessons/cube'), { params: Promise.resolve({ lessonKey: 'cube' }) })
    const sharedFeed = (await sharedLesson.json() as { activities: Array<{ activityKey: string; submissions: Array<{ id: string }> }> }).activities
      .find((activity) => activity.activityKey === 'creative_build')?.submissions ?? []
    expect(sharedFeed.map((post) => post.id)).not.toContain(otherStudentPost.submissionId)
    expect((await detailRoute.GET(request(`http://test/api/practical/submissions/${otherStudentPost.submissionId}`, undefined, 'GET'), { params: Promise.resolve({ submissionId: otherStudentPost.submissionId }) })).status).toBe(404)

    const crossStudentCommentResponse = await commentRoute.POST(request(`http://test/api/practical/submissions/${otherStudentPost.submissionId}/comments`, { attemptId: otherStudentPost.attemptId, body: 'Sản phẩm của bạn rất sáng tạo.' }), { params: Promise.resolve({ submissionId: otherStudentPost.submissionId }) })
    expect(crossStudentCommentResponse.status).toBe(404)

    const commentResponse = await commentRoute.POST(request(`http://test/api/practical/submissions/${first.submissionId}/comments`, { attemptId: first.attemptId, body: 'Em đã đo lại đủ ba kích thước.' }), { params: Promise.resolve({ submissionId: first.submissionId }) })
    expect(commentResponse.status).toBe(201)
    const imageComment = new FormData()
    imageComment.set('attemptId', first.attemptId)
    imageComment.set('body', '')
    imageComment.set('media', new Blob([fileBytes], { type: 'image/jpeg' }), 'comment.jpg')
    const imageCommentResponse = await commentRoute.POST(new Request(`http://test/api/practical/submissions/${first.submissionId}/comments`, { method: 'POST', body: imageComment }), { params: Promise.resolve({ submissionId: first.submissionId }) })
    expect(imageCommentResponse.status).toBe(201)
    const commentDetailResponse = await detailRoute.GET(request(`http://test/api/practical/submissions/${first.submissionId}`, undefined, 'GET'), { params: Promise.resolve({ submissionId: first.submissionId }) })
    const commentDetail = await commentDetailResponse.json() as { comments: Array<{ media: { kind: string; url: string } | null }> }
    const attachedImage = commentDetail.comments.find((item) => item.media?.kind === 'image')?.media
    expect(attachedImage).toBeDefined()
    const viewedCommentImage = await uploadRoute.GET(new Request(new URL(attachedImage!.url, 'http://test')))
    expect(new Uint8Array(await viewedCommentImage.arrayBuffer())).toEqual(fileBytes)
    const commentVideoBytes = new Uint8Array(await readFile(join(process.cwd(), 'src/modules/practical-project/fixtures/one-second.mp4')))
    const videoComment = new FormData()
    videoComment.set('attemptId', first.attemptId)
    videoComment.set('body', 'Video sản phẩm')
    videoComment.set('media', new Blob([commentVideoBytes], { type: 'video/mp4' }), 'comment.mp4')
    expect((await commentRoute.POST(new Request(`http://test/api/practical/submissions/${first.submissionId}/comments`, { method: 'POST', body: videoComment }), { params: Promise.resolve({ submissionId: first.submissionId }) })).status).toBe(201)
    const videoCommentDetail = await detailRoute.GET(request(`http://test/api/practical/submissions/${first.submissionId}`, undefined, 'GET'), { params: Promise.resolve({ submissionId: first.submissionId }) })
    const videoComments = (await videoCommentDetail.json() as { comments: Array<{ media: { kind: string; url: string } | null }> }).comments
    const attachedVideo = videoComments.find((item) => item.media?.kind === 'video')?.media
    expect(attachedVideo).toBeDefined()
    const viewedCommentVideo = await uploadRoute.GET(new Request(new URL(attachedVideo!.url, 'http://test'), { headers: { Range: 'bytes=0-31' } }))
    expect(viewedCommentVideo.status).toBe(206)
    expect(new Uint8Array(await viewedCommentVideo.arrayBuffer())).toEqual(commentVideoBytes.slice(0, 32))
    const invalidComment = new FormData()
    invalidComment.set('attemptId', first.attemptId)
    invalidComment.set('body', '')
    invalidComment.set('media', new Blob([new Uint8Array([1, 2, 3])], { type: 'image/jpeg' }), 'fake.jpg')
    expect((await commentRoute.POST(new Request(`http://test/api/practical/submissions/${first.submissionId}/comments`, { method: 'POST', body: invalidComment }), { params: Promise.resolve({ submissionId: first.submissionId }) })).status).toBe(400)
    expect((await database.select({ status: schema.practicalSubmissions.status }).from(schema.practicalSubmissions).where(eq(schema.practicalSubmissions.id, first.submissionId)))[0]?.status).toBe('submitted')

    state.sessionCookie = session(ids.otherStudent, 'Học sinh Bình', 'student.binh.practical', 'student')
    expect((await detailRoute.GET(request(`http://test/api/practical/submissions/${first.submissionId}`, undefined, 'GET'), { params: Promise.resolve({ submissionId: first.submissionId }) })).status).toBe(404)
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
    const adminSubmissions = (await adminList.json() as { submissions: Array<{ id: string; lessonKey: string; activityKey: string; commentCount: number; teacherCommentCount: number }> }).submissions
    expect(adminSubmissions).toHaveLength(3)
    expect(adminSubmissions.find((item) => item.id === first.submissionId)).toMatchObject({ commentCount: 3, teacherCommentCount: 0 })
    const managedStudentRoute = await import('@/app/api/management/students/[studentId]/route')
    const studentProfile = await managedStudentRoute.GET(request(`http://test/api/management/students/${ids.student}`, undefined, 'GET'), { params: Promise.resolve({ studentId: ids.student }) })
    const studentWork = (await studentProfile.json() as { details: { work: { practical: Array<{ id: string; activityKey: string }> } } }).details.work
    expect(studentWork.practical.map((item) => item.id)).toEqual(expect.arrayContaining([first.submissionId, secondPost.submissionId]))
    expect(studentWork.practical.every((item) => item.activityKey === 'creative_build')).toBe(true)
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
    const afterFeedback = await managedStudentRoute.GET(request(`http://test/api/management/students/${ids.student}`, undefined, 'GET'), { params: Promise.resolve({ studentId: ids.student }) })
    const feedbackWork = (await afterFeedback.json() as { details: { work: { practical: Array<{ id: string; latestFeedback: { body: string } | null }> } } }).details.work
    expect(feedbackWork.practical.find((item) => item.id === first.submissionId)?.latestFeedback?.body).toBe('Em dán lại mặt bên cho kín nhé.')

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
    const finalEditedData = await finalEditedDetail.json() as { attempts: Array<{ id: string }>; comments: Array<{ body: string }> }
    expect(finalEditedData.comments.some((comment) => comment.body === 'Em thích ý tưởng này.')).toBe(true)
    const deleteCommentMedia = new FormData()
    deleteCommentMedia.set('attemptId', finalEditedData.attempts[0]!.id)
    deleteCommentMedia.set('body', '')
    deleteCommentMedia.set('media', new Blob([fileBytes], { type: 'image/jpeg' }), 'before-delete.jpg')
    expect((await commentRoute.POST(new Request(`http://test/api/practical/submissions/${secondPost.submissionId}/comments`, { method: 'POST', body: deleteCommentMedia }), { params: Promise.resolve({ submissionId: secondPost.submissionId }) })).status).toBe(201)
    const deleteResponse = await detailRoute.DELETE(request(`http://test/api/practical/submissions/${secondPost.submissionId}`, undefined, 'DELETE'), { params: Promise.resolve({ submissionId: secondPost.submissionId }) })
    expect(deleteResponse.status).toBe(200)
    const deletedCommentMedia = await database.select().from(schema.objectStorageDeletionOutbox)
      .where(eq(schema.objectStorageDeletionOutbox.reason, 'student_post_delete'))
    expect(deletedCommentMedia.some((item) => item.objectKey.startsWith(`practical/comments/${secondPost.submissionId}/`) && item.status === 'completed')).toBe(true)
    const remainingStudentLesson = await practicalLessonRoute.GET(new Request('http://test/api/practical/lessons/cube'), { params: Promise.resolve({ lessonKey: 'cube' }) })
    const remainingLessonData = await remainingStudentLesson.json() as { activities: Array<{ activityKey: string; submissions: Array<{ id: string }> }> }
    expect(remainingLessonData.activities.find((activity) => activity.activityKey === 'creative_build')?.submissions.map((post) => post.id)).toEqual([first.submissionId])

    state.sessionCookie = otherStudentSession
    const videoBytes = new Uint8Array(await readFile(join(process.cwd(), 'src/modules/practical-project/fixtures/one-second.mp4')))
    const videoPost = await submissionRoute.POST(request('http://test/api/practical/submissions', {
      ...payload,
      assets: [{ name: 'demo.mp4', mimeType: 'video/mp4', byteSize: videoBytes.length, durationSeconds: 1 }],
    }))
    expect(videoPost.status).toBe(201)
    const preparedVideo = await videoPost.json() as { submissionId: string; attemptId: string; uploadIntents: Array<{ url: string; headers: Record<string, string> }> }
    expect((await uploadRoute.PUT(new Request(new URL(preparedVideo.uploadIntents[0]!.url, 'http://test'), {
      method: 'PUT', headers: preparedVideo.uploadIntents[0]!.headers, body: videoBytes,
    }))).status).toBe(204)
    expect((await finalizeRoute.POST(request(`http://test/api/practical/submission-attempts/${preparedVideo.attemptId}/finalize`), { params: Promise.resolve({ attemptId: preparedVideo.attemptId }) })).status).toBe(200)
    const videoDetail = await detailRoute.GET(request(`http://test/api/practical/submissions/${preparedVideo.submissionId}`, undefined, 'GET'), { params: Promise.resolve({ submissionId: preparedVideo.submissionId }) })
    const videoData = await videoDetail.json() as { assets: Array<{ kind: string; url: string }> }
    expect(videoData.assets[0]?.kind).toBe('video')
    const videoRange = await uploadRoute.GET(new Request(new URL(videoData.assets[0]!.url, 'http://test'), { headers: { Range: 'bytes=0-31' } }))
    expect(videoRange.status).toBe(206)
    expect(videoRange.headers.get('content-type')).toBe('video/mp4')
    expect(new Uint8Array(await videoRange.arrayBuffer())).toEqual(videoBytes.slice(0, 32))

    const gifBytes = new Uint8Array(Buffer.from('R0lGODlhAQABAAD/ACwAAAAAAQABAAACAUwAOw==', 'base64'))
    const gifPost = await submissionRoute.POST(request('http://test/api/practical/submissions', {
      ...payload,
      assets: [{ name: 'demo.gif', mimeType: 'image/gif', byteSize: gifBytes.length, durationSeconds: null }],
    }))
    expect(gifPost.status).toBe(201)
    const preparedGif = await gifPost.json() as { submissionId: string; attemptId: string; uploadIntents: Array<{ url: string; headers: Record<string, string> }> }
    expect((await uploadRoute.PUT(new Request(new URL(preparedGif.uploadIntents[0]!.url, 'http://test'), {
      method: 'PUT', headers: preparedGif.uploadIntents[0]!.headers, body: gifBytes,
    }))).status).toBe(204)
    expect((await finalizeRoute.POST(request(`http://test/api/practical/submission-attempts/${preparedGif.attemptId}/finalize`), { params: Promise.resolve({ attemptId: preparedGif.attemptId }) })).status).toBe(200)
    const gifDetail = await detailRoute.GET(request(`http://test/api/practical/submissions/${preparedGif.submissionId}`, undefined, 'GET'), { params: Promise.resolve({ submissionId: preparedGif.submissionId }) })
    const gifData = await gifDetail.json() as { assets: Array<{ kind: string; url: string }> }
    expect(gifData.assets[0]?.kind).toBe('image')
    const inlineGif = await uploadRoute.GET(new Request(new URL(gifData.assets[0]!.url, 'http://test')))
    expect(inlineGif.headers.get('content-type')).toBe('image/gif')
    expect(new Uint8Array(await inlineGif.arrayBuffer())).toEqual(gifBytes)

    const classmateSession = session(ids.classmate, 'Học sinh Chi', 'student.chi.practical', 'student')
    const classmatePost = await uploadAndFinalize('initial', undefined, classmateSession)
    state.sessionCookie = studentSession
    const sameClassFeed = await practicalLessonRoute.GET(new Request('http://test/api/practical/lessons/cube'), { params: Promise.resolve({ lessonKey: 'cube' }) })
    const sameClassPosts = (await sameClassFeed.json() as { activities: Array<{ activityKey: string; submissions: Array<{ id: string }> }> }).activities
      .find((activity) => activity.activityKey === 'creative_build')?.submissions ?? []
    expect(sameClassPosts.map((post) => post.id)).toContain(classmatePost.submissionId)
    expect((await detailRoute.GET(request(`http://test/api/practical/submissions/${classmatePost.submissionId}`, undefined, 'GET'), { params: Promise.resolve({ submissionId: classmatePost.submissionId }) })).status).toBe(200)
    expect((await commentRoute.POST(request(`http://test/api/practical/submissions/${classmatePost.submissionId}/comments`, { attemptId: classmatePost.attemptId, body: 'Bài làm rất sáng tạo.' }), { params: Promise.resolve({ submissionId: classmatePost.submissionId }) })).status).toBe(201)

    await database.update(schema.classroomMemberships).set({ classroomId: ids.otherClassroom })
      .where(eq(schema.classroomMemberships.studentId, ids.classmate))
    const afterTransfer = await practicalLessonRoute.GET(new Request('http://test/api/practical/lessons/cube'), { params: Promise.resolve({ lessonKey: 'cube' }) })
    const afterTransferPosts = (await afterTransfer.json() as { activities: Array<{ activityKey: string; submissions: Array<{ id: string }> }> }).activities
      .find((activity) => activity.activityKey === 'creative_build')?.submissions ?? []
    expect(afterTransferPosts.map((post) => post.id)).not.toContain(classmatePost.submissionId)
    expect((await detailRoute.GET(request(`http://test/api/practical/submissions/${classmatePost.submissionId}`, undefined, 'GET'), { params: Promise.resolve({ submissionId: classmatePost.submissionId }) })).status).toBe(404)
    state.sessionCookie = classmateSession
    expect((await detailRoute.GET(request(`http://test/api/practical/submissions/${classmatePost.submissionId}`, undefined, 'GET'), { params: Promise.resolve({ submissionId: classmatePost.submissionId }) })).status).toBe(200)
  }, 15000)
})
