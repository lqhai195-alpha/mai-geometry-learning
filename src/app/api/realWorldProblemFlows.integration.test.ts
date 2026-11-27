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
const adminId = crypto.randomUUID()
const otherTeacherId = crypto.randomUUID()
const studentId = crypto.randomUUID()
const otherStudentId = crypto.randomUUID()
const classmateId = crypto.randomUUID()
const classroomId = crypto.randomUUID()
const secondClassroomId = crypto.randomUUID()
const academicYearId = crypto.randomUUID()
const originalSecret = process.env.AUTH_SECRET
const originalMediaDirectory = process.env.LOCAL_MEDIA_DIR

describe('real-world problem step', () => {
  beforeAll(async () => {
    process.env.AUTH_SECRET = 'real-world-problem-test-secret-with-at-least-32-characters'
    directory = await mkdtemp(join(tmpdir(), 'mai-real-world-problem-'))
    process.env.LOCAL_MEDIA_DIR = join(directory, 'media')
    client = createClient({ url: `file:${join(directory, 'flows.db')}` })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })
    state.database = database
    const { hashPassword } = await import('@/lib/learningAuth')
    const passwordHash = hashPassword('safe-password')
    await database.insert(schema.learningUsers).values([
      { id: adminId, name: 'Quản trị viên', username: 'admin.realworld', email: 'admin.realworld@example.invalid', passwordHash, role: 'admin', status: 'active', passwordVersion: 1, mustChangePassword: 0 },
      { id: teacherId, name: 'Cô Mai', username: 'teacher.realworld', email: 'teacher.realworld@example.invalid', passwordHash, role: 'teacher', status: 'active', passwordVersion: 1, mustChangePassword: 0 },
      { id: otherTeacherId, name: 'Thầy Nam', username: 'other.teacher.realworld', email: 'other.teacher.realworld@example.invalid', passwordHash, role: 'teacher', status: 'active', passwordVersion: 1, mustChangePassword: 0 },
      { id: studentId, name: 'Học sinh An', username: 'student.realworld', email: 'student.realworld@example.invalid', passwordHash, role: 'student', status: 'active', passwordVersion: 1, mustChangePassword: 0 },
      { id: otherStudentId, name: 'Học sinh Bình', username: 'other.student.realworld', email: 'other.student.realworld@example.invalid', passwordHash, role: 'student', status: 'active', passwordVersion: 1, mustChangePassword: 0 },
      { id: classmateId, name: 'Học sinh Chi', username: 'classmate.realworld', email: 'classmate.realworld@example.invalid', passwordHash, role: 'student', status: 'active', passwordVersion: 1, mustChangePassword: 0 },
    ])
    await database.insert(schema.studentProfiles).values([
      { userId: studentId, teacherId },
      { userId: otherStudentId, teacherId: otherTeacherId },
      { userId: classmateId, teacherId },
    ])
    await database.insert(schema.academicYears).values({ id: academicYearId, label: '2026-2027', startAt: 1, endAt: 9999999999, status: 'active', createdBy: adminId })
    await database.insert(schema.classrooms).values([
      { id: classroomId, teacherId, currentTeacherId: teacherId, academicYearId, name: '7A', status: 'active' },
      { id: secondClassroomId, teacherId, currentTeacherId: teacherId, academicYearId, name: '7B', status: 'active' },
    ])
    await database.insert(schema.classroomMemberships).values([
      { id: crypto.randomUUID(), classroomId, studentId, academicYearId, status: 'active', joinedAt: 1, membershipSource: 'teacher_assignment' },
      { id: crypto.randomUUID(), classroomId: secondClassroomId, studentId: classmateId, academicYearId, status: 'active', joinedAt: 1, membershipSource: 'teacher_assignment' },
    ])
  })

  afterAll(async () => {
    state.database = null
    state.sessionCookie = undefined
    client.close()
    await rm(directory, { recursive: true, force: true })
    if (originalSecret === undefined) delete process.env.AUTH_SECRET
    else process.env.AUTH_SECRET = originalSecret
    if (originalMediaDirectory === undefined) delete process.env.LOCAL_MEDIA_DIR
    else process.env.LOCAL_MEDIA_DIR = originalMediaDirectory
  })

  it('lets the assigned teacher publish an image problem and the student submit text or a file', async () => {
    const { createSessionToken } = await import('@/lib/learningAuth')
    const route = await import('@/app/api/real-world-problems/[lessonKey]/route')
    const context = { params: Promise.resolve({ lessonKey: 'cube' }) }
    const url = 'http://localhost/api/real-world-problems/cube'
    const signIn = (id: string, username: string, role: 'student' | 'teacher' | 'admin') => {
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
    question.set('targetClassroomIds', JSON.stringify([classroomId]))
    question.set('questionImage', new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0])], { type: 'image/png' }), 'cube.png')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: question }), context)).status).toBe(200)

    signIn(classmateId, 'classmate.realworld', 'student')
    expect((await (await route.GET(new Request(url), context)).json()).problem).not.toBeNull()

    signIn(teacherId, 'teacher.realworld', 'teacher')
    const includeSecondClass = new FormData()
    includeSecondClass.set('prompt', 'Một hộp hình lập phương cạnh 4 cm. Tính diện tích toàn phần.')
    includeSecondClass.set('targetClassroomIds', JSON.stringify([classroomId, secondClassroomId]))
    expect((await route.PUT(new Request(url, { method: 'PUT', body: includeSecondClass }), context)).status).toBe(200)

    signIn(classmateId, 'classmate.realworld', 'student')
    expect((await (await route.GET(new Request(url), context)).json()).problem).not.toBeNull()

    signIn(otherTeacherId, 'other.teacher.realworld', 'teacher')
    const otherTeacherView = await (await route.GET(new Request(url), context)).json()
    expect(otherTeacherView.problem.prompt).toContain('cạnh 4 cm')
    expect(otherTeacherView.problem.teacherName).toBe('Cô Mai')
    expect(otherTeacherView.canEditProblem).toBe(true)
    expect(otherTeacherView.canDeleteProblem).toBe(false)
    const sharedEdit = new FormData()
    sharedEdit.set('problemId', otherTeacherView.problem.id)
    sharedEdit.set('prompt', 'Một hộp hình lập phương cạnh 4 cm. Tính diện tích toàn phần và giải thích cách tính.')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: sharedEdit }), context)).status).toBe(200)
    expect((await (await route.GET(new Request(url), context)).json()).problem.prompt).toContain('giải thích cách tính')
    signIn(teacherId, 'teacher.realworld', 'teacher')
    expect((await (await route.GET(new Request(url), context)).json()).problem.prompt).toContain('giải thích cách tính')

    signIn(studentId, 'student.realworld', 'student')
    const visible = await (await route.GET(new Request(url), context)).json()
    expect(visible.problem.prompt).toContain('cạnh 4 cm')
    expect(visible.problem.imageUrl).toContain('/api/practical/uploads/local')
    const answer = new FormData()
    answer.set('answerText', 'S = 6 × 4² = 96 cm²')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: answer }), context)).status).toBe(200)
    const firstAnswer = await (await route.GET(new Request(url), context)).json()
    expect(firstAnswer.submission.answerText).toBe('S = 6 × 4² = 96 cm²')
    signIn(classmateId, 'classmate.realworld', 'student')
    expect((await (await route.GET(new Request(url), context)).json()).responses).toHaveLength(0)
    await database.update(schema.classroomMemberships).set({ classroomId })
      .where(eq(schema.classroomMemberships.studentId, classmateId))
    expect((await (await route.GET(new Request(url), context)).json()).responses).toHaveLength(1)
    await database.update(schema.classroomMemberships).set({ classroomId: secondClassroomId })
      .where(eq(schema.classroomMemberships.studentId, studentId))
    expect((await (await route.GET(new Request(url), context)).json()).responses).toHaveLength(0)
    await database.update(schema.classroomMemberships).set({ classroomId })
      .where(eq(schema.classroomMemberships.studentId, studentId))
    signIn(studentId, 'student.realworld', 'student')

    const fileAnswer = new FormData()
    fileAnswer.set('answerText', '')
    fileAnswer.set('answerFile', new Blob([new TextEncoder().encode('%PDF-1.4\n')], { type: 'application/pdf' }), 'bai-lam.pdf')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: fileAnswer }), context)).status).toBe(200)
    const submitted = await (await route.GET(new Request(url), context)).json()
    expect(submitted.submissions).toHaveLength(2)
    expect(submitted.submissions[0].answerText).toContain('96 cm²')
    expect(submitted.submission.fileName).toBe('bai-lam.pdf')
    expect(submitted.submission.fileUrl).toContain('/api/practical/uploads/local')
    const replacement = new FormData()
    replacement.set('submissionId', submitted.submission.id)
    replacement.set('answerFile', new Blob([new TextEncoder().encode('%PDF-1.4\nnew')], { type: 'application/pdf' }), 'bai-lam-moi.pdf')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: replacement }), context)).status).toBe(200)
    const [cleanedFile] = await database.select().from(schema.objectStorageDeletionOutbox)
      .where(eq(schema.objectStorageDeletionOutbox.reason, 'real_world_answer_file_replaced')).limit(1)
    expect(cleanedFile?.status).toBe('completed')

    const video = new Uint8Array([0, 0, 0, 16, 102, 116, 121, 112, 105, 115, 111, 109, 0, 0, 0, 0])
    const prepared = await route.POST(new Request(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ problemId: visible.problem.id, fileName: 'loi-giai.mp4', mimeType: 'video/mp4', byteSize: video.length }),
    }), context)
    expect(prepared.status).toBe(200)
    const upload = await prepared.json()
    const { parseLocalMediaToken, putLocalMediaObject } = await import('@/modules/practical-project/infrastructure/localMediaStorage')
    const token = new URL(upload.uploadIntent.url, 'http://localhost').searchParams.get('token')
    const payload = parseLocalMediaToken(token!)
    expect(payload).not.toBeNull()
    await putLocalMediaObject(payload!, video, 'video/mp4')
    const videoAnswer = new FormData()
    videoAnswer.set('problemId', visible.problem.id)
    videoAnswer.set('uploadedObjectKey', upload.objectKey)
    videoAnswer.set('uploadedMimeType', 'video/mp4')
    videoAnswer.set('uploadedFileName', 'loi-giai.mp4')
    videoAnswer.set('uploadedByteSize', String(video.length))
    expect((await route.PUT(new Request(url, { method: 'PUT', body: videoAnswer }), context)).status).toBe(200)
    const withVideo = await (await route.GET(new Request(url), context)).json()
    expect(withVideo.submissions).toHaveLength(3)
    expect(withVideo.responses[2].fileMimeType).toBe('video/mp4')
    expect((await route.DELETE(new Request(url, {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uploadedObjectKey: upload.objectKey }),
    }), context)).status).toBe(409)

    signIn(teacherId, 'teacher.realworld', 'teacher')
    expect((await (await route.GET(new Request(url), context)).json()).problemLocked).toBe(true)
    const changedQuestion = new FormData()
    changedQuestion.set('prompt', 'Một câu hỏi khác sau khi học sinh đã nộp bài.')
    changedQuestion.set('targetClassroomIds', JSON.stringify([classroomId, secondClassroomId]))
    expect((await route.PUT(new Request(url, { method: 'PUT', body: changedQuestion }), context)).status).toBe(200)
    expect((await (await route.GET(new Request(url), context)).json()).problem.prompt).toContain('Một câu hỏi khác')

    signIn(studentId, 'student.realworld', 'student')
    const videoId = withVideo.responses[2].id
    expect((await route.DELETE(new Request(url, {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ submissionId: videoId }),
    }), context)).status).toBe(200)
    expect((await (await route.GET(new Request(url), context)).json()).responses).toHaveLength(2)
    const [deletedVideo] = await database.select().from(schema.objectStorageDeletionOutbox)
      .where(eq(schema.objectStorageDeletionOutbox.reason, 'real_world_answer_file_deleted')).limit(1)
    expect(deletedVideo?.status).toBe('completed')

    const gif = new Uint8Array([71, 73, 70, 56, 57, 97, 1, 0, 1, 0])
    const gifAnswer = new FormData()
    gifAnswer.set('problemId', visible.problem.id)
    gifAnswer.set('answerFile', new Blob([gif], { type: 'image/gif' }), 'loi-giai.gif')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: gifAnswer }), context)).status).toBe(200)
    const withGif = await (await route.GET(new Request(url), context)).json()
    const gifCard = withGif.responses.find((item: { fileMimeType: string | null }) => item.fileMimeType === 'image/gif')
    expect(gifCard.fileUrl).toContain('/api/practical/uploads/local')
    const mediaRoute = await import('@/app/api/practical/uploads/local/route')
    const servedGif = await mediaRoute.GET(new Request(new URL(gifCard.fileUrl, 'http://localhost')))
    expect(servedGif.headers.get('content-type')).toBe('image/gif')
    expect(new Uint8Array(await servedGif.arrayBuffer())).toEqual(gif)

    signIn(otherStudentId, 'other.student.realworld', 'student')
    expect((await (await route.GET(new Request(url), context)).json()).problem).not.toBeNull()

    signIn(otherTeacherId, 'other.teacher.realworld', 'teacher')
    const newQuestion = new FormData()
    newQuestion.set('action', 'create')
    newQuestion.set('prompt', 'Một khối lập phương có cạnh 5 cm. Tính thể tích.')
    newQuestion.set('questionImage', new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0])], { type: 'image/png' }), 'second-cube.png')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: newQuestion }), context)).status).toBe(200)
    signIn(teacherId, 'teacher.realworld', 'teacher')
    const teacherView = await (await route.GET(new Request(url), context)).json()
    expect(teacherView.problems).toHaveLength(2)
    expect(teacherView.problem.teacherName).toBe('Cô Mai')
    expect(teacherView.canEditProblem).toBe(true)
    const otherProblemId = teacherView.problems.find((item: { teacherName: string }) => item.teacherName === 'Thầy Nam')?.id
    const selectedForeign = await (await route.GET(new Request(`${url}?problemId=${otherProblemId}`), context)).json()
    expect(selectedForeign.problem.teacherName).toBe('Thầy Nam')
    expect(selectedForeign.canEditProblem).toBe(true)
    expect(selectedForeign.canDeleteProblem).toBe(false)
    const deleteProblem = (problemId: string) => new Request(url, {
      method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ problemId }),
    })
    expect((await route.DELETE(deleteProblem(otherProblemId), context)).status).toBe(404)
    signIn(adminId, 'admin.realworld', 'admin')
    const adminView = await (await route.GET(new Request(`${url}?problemId=${otherProblemId}`), context)).json()
    expect(adminView.canEditProblem).toBe(true)
    const adminEdit = new FormData()
    adminEdit.set('problemId', otherProblemId)
    adminEdit.set('prompt', 'Một khối lập phương cạnh 6 cm. Tính thể tích.')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: adminEdit }), context)).status).toBe(200)
    expect((await (await route.GET(new Request(`${url}?problemId=${otherProblemId}`), context)).json()).problem.prompt).toContain('cạnh 6 cm')
    signIn(teacherId, 'teacher.realworld', 'teacher')
    expect((await route.DELETE(deleteProblem(teacherView.problem.id), context)).status).toBe(200)
    expect((await (await route.GET(new Request(url), context)).json()).problems).toHaveLength(1)
    expect((await database.select().from(schema.realWorldProblemSubmissions)
      .where(eq(schema.realWorldProblemSubmissions.problemId, teacherView.problem.id))).length).toBeGreaterThan(0)
    signIn(adminId, 'admin.realworld', 'admin')
    expect((await route.DELETE(deleteProblem(otherProblemId), context)).status).toBe(200)
    const afterOwnerDeletion = await (await route.GET(new Request(url), context)).json()
    expect(afterOwnerDeletion.problems).toHaveLength(0)
  })

  it('keeps rectangular-prism answers and comments under their own problem tab', async () => {
    const { createSessionToken } = await import('@/lib/learningAuth')
    const route = await import('@/app/api/real-world-problems/[lessonKey]/route')
    const commentsRoute = await import('@/app/api/real-world-problems/[lessonKey]/comments/route')
    const context = { params: Promise.resolve({ lessonKey: 'rectangular_prism' }) }
    const url = 'http://localhost/api/real-world-problems/rectangular_prism'
    const signIn = (id: string, username: string, role: 'student' | 'teacher' | 'admin') => {
      state.sessionCookie = createSessionToken({ id, name: username, username, role, teacherTitle: role === 'teacher' ? 'co' : null, passwordVersion: 1, mustChangePassword: false })
    }

    signIn(teacherId, 'teacher.realworld', 'teacher')
    const teacherView = await (await route.GET(new Request(url), context)).json()
    expect(teacherView.problems).toHaveLength(2)
    expect(teacherView.problems[0].prompt).toContain('40 cm')
    expect(teacherView.problems[0].imageUrl).toBe('/real-world/rectangular-prism/gift-box-open.webp')
    expect(teacherView.problems[1].prompt).toContain('180.000 đồng/m²')
    const [gift, aquarium] = teacherView.problems
    const extraQuestion = new FormData()
    extraQuestion.set('action', 'create')
    extraQuestion.set('prompt', 'Một hộp đựng sách có kích thước 30 cm, 20 cm, 10 cm. Tính thể tích.')
    extraQuestion.set('targetClassroomIds', JSON.stringify([classroomId, secondClassroomId]))
    extraQuestion.set('questionImage', new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0])], { type: 'image/png' }), 'book-box.png')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: extraQuestion }), context)).status).toBe(200)
    const expanded = await (await route.GET(new Request(url), context)).json()
    expect(expanded.problems).toHaveLength(3)
    expect(expanded.problems[2].prompt).toContain('hộp đựng sách')

    signIn(studentId, 'student.realworld', 'student')
    const giftAnswer = new FormData()
    giftAnswer.set('problemId', gift.id)
    giftAnswer.set('answerText', 'Cần 4.345 cm² giấy gói quà.')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: giftAnswer }), context)).status).toBe(200)
    const aquariumAnswer = new FormData()
    aquariumAnswer.set('problemId', aquarium.id)
    aquariumAnswer.set('answerText', 'Tiền kính là 273.600 đồng.')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: aquariumAnswer }), context)).status).toBe(200)
    const giftView = await (await route.GET(new Request(`${url}?problemId=${gift.id}`), context)).json()
    const aquariumView = await (await route.GET(new Request(`${url}?problemId=${aquarium.id}`), context)).json()
    expect(giftView.submission.answerText).toContain('4.345')
    expect(aquariumView.submission.answerText).toContain('273.600')
    expect(giftView.responses).toHaveLength(1)
    expect(aquariumView.responses).toHaveLength(1)
    expect(giftView.responses[0].id).not.toBe(aquariumView.responses[0].id)

    const commentUrl = `${url}/comments`
    const body = JSON.stringify({ submissionId: giftView.responses[0].id, body: 'Em đã kiểm tra lại phép tính.' })
    expect((await commentsRoute.POST(new Request(commentUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }), context)).status).toBe(201)
    signIn(teacherId, 'teacher.realworld', 'teacher')
    const teacherComment = JSON.stringify({ submissionId: giftView.responses[0].id, body: 'Em trình bày thêm bước cộng 10% nhé.' })
    expect((await commentsRoute.POST(new Request(commentUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: teacherComment }), context)).status).toBe(201)
    const commentedGift = await (await route.GET(new Request(`${url}?problemId=${gift.id}`), context)).json()
    const untouchedAquarium = await (await route.GET(new Request(`${url}?problemId=${aquarium.id}`), context)).json()
    expect(commentedGift.responses[0].comments).toHaveLength(2)
    expect(untouchedAquarium.responses[0].comments).toHaveLength(0)

    const managedListRoute = await import('@/app/api/management/real-world-submissions/route')
    const managedDetailRoute = await import('@/app/api/management/real-world-submissions/[submissionId]/route')
    const managedUrl = 'http://localhost/api/management/real-world-submissions'
    const detailContext = { params: Promise.resolve({ submissionId: giftView.responses[0].id }) }
    const teacherList = await (await managedListRoute.GET()).json()
    const managedGift = teacherList.submissions.find((item: { id: string }) => item.id === giftView.responses[0].id)
    expect(managedGift).toMatchObject({ commentCount: 2, teacherCommentCount: 1, teacherId })
    const managedDetail = await (await managedDetailRoute.GET(new Request(`${managedUrl}/${giftView.responses[0].id}`), detailContext)).json()
    expect(managedDetail.submission.answerText).toContain('4.345')
    expect(managedDetail.comments.map((item: { body: string }) => item.body)).toEqual(expect.arrayContaining([
      'Em đã kiểm tra lại phép tính.',
      'Em trình bày thêm bước cộng 10% nhé.',
    ]))
    expect(managedDetail.comments).toHaveLength(2)
    const managedStudentRoute = await import('@/app/api/management/students/[studentId]/route')
    const profileResponse = await managedStudentRoute.GET(new Request(`http://localhost/api/management/students/${studentId}`), { params: Promise.resolve({ studentId }) })
    expect(profileResponse.status).toBe(200)
    const profile = await profileResponse.json() as { details: { work: { realWorld: Array<{ id: string; latestFeedback: { body: string } | null }> } } }
    expect(profile.details.work.realWorld.find((item) => item.id === giftView.responses[0].id)?.latestFeedback?.body).toBe('Em trình bày thêm bước cộng 10% nhé.')
    signIn(otherTeacherId, 'other.teacher.realworld', 'teacher')
    expect((await (await managedListRoute.GET()).json()).submissions).toHaveLength(0)
    expect((await managedDetailRoute.GET(new Request(`${managedUrl}/${giftView.responses[0].id}`), detailContext)).status).toBe(404)
    signIn(adminId, 'admin.realworld', 'admin')
    expect((await (await managedListRoute.GET()).json()).submissions.length).toBeGreaterThan(0)
    expect((await managedDetailRoute.GET(new Request(`${managedUrl}/${giftView.responses[0].id}`), detailContext)).status).toBe(200)

    signIn(studentId, 'student.realworld', 'student')
    expect((await managedListRoute.GET()).status).toBe(403)
    expect((await managedDetailRoute.GET(new Request(`${managedUrl}/${giftView.responses[0].id}`), detailContext)).status).toBe(403)
    const secondGiftAnswer = new FormData()
    secondGiftAnswer.set('problemId', gift.id)
    secondGiftAnswer.set('answerText', 'Em kiểm tra lại và có thêm một cách giải khác.')
    expect((await route.PUT(new Request(url, { method: 'PUT', body: secondGiftAnswer }), context)).status).toBe(200)
    const multipleGift = await (await route.GET(new Request(`${url}?problemId=${gift.id}`), context)).json()
    expect(multipleGift.responses).toHaveLength(2)
    expect(multipleGift.responses[0].comments).toHaveLength(2)

    signIn(teacherId, 'teacher.realworld', 'teacher')
    const deleteBody = JSON.stringify({ submissionId: giftView.responses[0].id })
    expect((await route.DELETE(new Request(url, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: deleteBody }), context)).status).toBe(403)

    signIn(otherStudentId, 'other.student.realworld', 'student')
    expect((await (await route.GET(new Request(`${url}?problemId=${gift.id}`), context)).json()).responses).toHaveLength(0)
    expect((await commentsRoute.POST(new Request(commentUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }), context)).status).toBe(404)
    expect((await route.DELETE(new Request(url, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: deleteBody }), context)).status).toBe(404)

    signIn(studentId, 'student.realworld', 'student')
    expect((await route.DELETE(new Request(url, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: deleteBody }), context)).status).toBe(200)
    const afterDeletion = await (await route.GET(new Request(`${url}?problemId=${gift.id}`), context)).json()
    expect(afterDeletion.responses).toHaveLength(1)
    expect(afterDeletion.responses[0].answerText).toContain('cách giải khác')
    const removedComments = await database.select().from(schema.realWorldProblemComments)
      .where(eq(schema.realWorldProblemComments.submissionId, giftView.responses[0].id))
    expect(removedComments).toHaveLength(0)
    signIn(teacherId, 'teacher.realworld', 'teacher')
    for (const problem of [gift, aquarium, expanded.problems[2]]) {
      expect((await route.DELETE(new Request(url, {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ problemId: problem.id }),
      }), context)).status).toBe(200)
    }
    const remaining = await (await route.GET(new Request(url), context)).json()
    expect(remaining.problems.filter((item: { teacherName: string }) => item.teacherName === 'Cô Mai')).toHaveLength(0)
    const repeated = await (await route.GET(new Request(url), context)).json()
    expect(repeated.problems.filter((item: { teacherName: string }) => item.teacherName === 'Cô Mai')).toHaveLength(0)
  })
})
