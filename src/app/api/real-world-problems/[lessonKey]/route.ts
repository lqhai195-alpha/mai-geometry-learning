import { NextResponse } from 'next/server'
import { and, asc, count, eq, inArray, isNull, max, or } from 'drizzle-orm'
import { isPublicPreview } from '@/core/config/appMode'
import { db, isDbConfigured } from '@/db/client'
import { learningUsers, realWorldProblemComments, realWorldProblems, realWorldProblemSubmissions } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { currentClassmateIds, currentStudentClassroomId } from '@/modules/classroom/infrastructure/studentClassAccess'
import { resolveAssessmentAttribution } from '@/modules/assessment/infrastructure/assessmentAttribution'
import { isCoreLessonKey } from '@/modules/curriculum/domain/lesson'
import { listSharedProblems, listStudentProblems, listTeacherProblems, parseTargetClassroomIds, teacherClassrooms } from '@/modules/real-world-problem/infrastructure/problemAccess'
import { getPracticalMediaStorage } from '@/modules/practical-project/infrastructure/mediaStorageFactory'
import { drainObjectStorageDeletionOutbox } from '@/modules/practical-project/infrastructure/objectDeletionOutbox'

export const runtime = 'nodejs'

type RouteContext = { params: Promise<{ lessonKey: string }> }
type Problem = typeof realWorldProblems.$inferSelect
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/bmp']
const ANSWER_TYPES = [...IMAGE_TYPES, 'video/mp4', 'application/pdf']
const MAX_VIDEO_BYTES = 50 * 1024 * 1024
const MAX_OTHER_BYTES = 10 * 1024 * 1024

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status })
}

function uploadedFile(value: FormDataEntryValue | null): File | null {
  return value && typeof value !== 'string' && value.size > 0 ? value : null
}

function validFileName(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]/g, '-').slice(-80) || 'bai-lam'
}

function validAnswerMetadata(mimeType: string, byteSize: number): boolean {
  return ANSWER_TYPES.includes(mimeType) && Number.isInteger(byteSize) && byteSize > 0 && byteSize <= (mimeType === 'video/mp4' ? MAX_VIDEO_BYTES : MAX_OTHER_BYTES)
}

function validSignature(bytes: Uint8Array, mimeType: string): boolean {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end))
  return mimeType === 'image/jpeg' ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    : mimeType === 'image/png' ? ascii(1, 4) === 'PNG'
      : mimeType === 'image/webp' ? ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP'
        : mimeType === 'image/gif' ? ascii(0, 6) === 'GIF87a' || ascii(0, 6) === 'GIF89a'
          : mimeType === 'image/avif' ? ascii(4, 8) === 'ftyp' && ['avif', 'avis'].includes(ascii(8, 12))
            : mimeType === 'image/bmp' ? ascii(0, 2) === 'BM'
        : mimeType === 'video/mp4' ? ascii(4, 8) === 'ftyp'
          : ascii(0, 5) === '%PDF-'
}

async function checkedFile(file: File, kind: 'question' | 'answer') {
  if (kind === 'question' ? !IMAGE_TYPES.includes(file.type) || file.size > 5 * 1024 * 1024
    : !validAnswerMetadata(file.type, file.size)) {
    throw new Error(kind === 'question' ? 'Hình đề bài phải là JPG, PNG, WebP, GIF, AVIF hoặc BMP, tối đa 5 MB.' : 'Ảnh JPG, PNG, WebP, GIF, AVIF, BMP hoặc PDF tối đa 10 MB; video MP4 tối đa 50 MB.')
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (!validSignature(bytes, file.type)) throw new Error('Nội dung tệp không khớp định dạng đã chọn.')
  return bytes
}

async function imageUrl(problem: Problem, storage: ReturnType<typeof getPracticalMediaStorage>) {
  return problem.imageObjectKey.startsWith('public:')
    ? problem.imageObjectKey.slice('public:'.length)
    : (await storage.createReadUrl(problem.imageObjectKey)).url
}

export async function GET(request: Request, context: RouteContext) {
  const { lessonKey } = await context.params
  if (!isCoreLessonKey(lessonKey)) return error('Không tìm thấy hình khối.', 404)
  if (isPublicPreview()) return NextResponse.json({ problems: [], problem: null, submission: null, submissions: [], responses: [], canEditProblem: false, canDeleteProblem: false, problemLocked: false, canSubmit: false })
  const auth = await requireLearningRole()
  if (!auth.ok) return error('Bạn cần đăng nhập để xem đề bài.', auth.status)
  if (!isDbConfigured()) return error('Database chưa cấu hình.', 503)
  const assignmentId = new URL(request.url).searchParams.get('assignmentId') || null
  try {
    let problems: Problem[] = []
    if (auth.session.role === 'student') {
      const found = await listStudentProblems(auth.session.id, lessonKey, assignmentId)
      if (found.forbidden) return error('Bài giao không thuộc tài khoản học sinh này.', 403)
      problems = found.problems
    } else {
      if (auth.session.role === 'teacher') await listTeacherProblems(auth.session.id, lessonKey)
      problems = await listSharedProblems(lessonKey)
      if (auth.session.role === 'teacher') {
        problems.sort((left, right) => Number(right.teacherId === auth.session.id) - Number(left.teacherId === auth.session.id))
      }
    }
    const availableClassrooms = auth.session.role === 'teacher' ? await teacherClassrooms(auth.session.id) : []
    const requestedId = new URL(request.url).searchParams.get('problemId')
    const problem = problems.find((item) => item.id === requestedId) ?? problems[0] ?? null
    const owners = problems.length ? await db.select({ id: learningUsers.id, name: learningUsers.name })
      .from(learningUsers).where(inArray(learningUsers.id, [...new Set(problems.map((item) => item.teacherId))])) : []
    const ownerName = new Map(owners.map((owner) => [owner.id, owner.name]))
    const storage = getPracticalMediaStorage()
    const [submittedWork] = auth.session.role !== 'student' && problem
      ? await db.select({ total: count() }).from(realWorldProblemSubmissions)
          .where(eq(realWorldProblemSubmissions.problemId, problem.id))
      : []
    const viewerClassroomId = auth.session.role === 'student'
      ? await currentStudentClassroomId(auth.session.id) : null
    const classmateIds = viewerClassroomId ? await currentClassmateIds(viewerClassroomId) : []
    const responses = problem ? await db.select({
      id: realWorldProblemSubmissions.id,
      studentId: realWorldProblemSubmissions.studentId,
      studentName: learningUsers.name,
      answerText: realWorldProblemSubmissions.answerText,
      fileObjectKey: realWorldProblemSubmissions.fileObjectKey,
      fileMimeType: realWorldProblemSubmissions.fileMimeType,
      fileFileName: realWorldProblemSubmissions.fileFileName,
      submittedAt: realWorldProblemSubmissions.submittedAt,
      updatedAt: realWorldProblemSubmissions.updatedAt,
    }).from(realWorldProblemSubmissions)
      .innerJoin(learningUsers, eq(realWorldProblemSubmissions.studentId, learningUsers.id))
      .where(and(
        eq(realWorldProblemSubmissions.problemId, problem.id),
        auth.session.role === 'student' ? or(
          eq(realWorldProblemSubmissions.studentId, auth.session.id),
          viewerClassroomId && classmateIds.length ? and(
            eq(realWorldProblemSubmissions.classroomIdAtSubmission, viewerClassroomId),
            inArray(realWorldProblemSubmissions.studentId, classmateIds),
          ) : undefined,
        ) : undefined,
      ))
      .orderBy(asc(realWorldProblemSubmissions.createdAtMs), asc(realWorldProblemSubmissions.id)) : []
    const comments = responses.length ? await db.select({
      id: realWorldProblemComments.id,
      submissionId: realWorldProblemComments.submissionId,
      authorId: realWorldProblemComments.authorId,
      authorName: learningUsers.name,
      authorRole: learningUsers.role,
      body: realWorldProblemComments.body,
      createdAt: realWorldProblemComments.createdAt,
    }).from(realWorldProblemComments)
      .innerJoin(learningUsers, eq(realWorldProblemComments.authorId, learningUsers.id))
      .where(inArray(realWorldProblemComments.submissionId, responses.map((item) => item.id)))
      .orderBy(asc(realWorldProblemComments.createdAt), asc(realWorldProblemComments.id)) : []
    const responseCards = await Promise.all(responses.map(async (item) => ({
      id: item.id, studentId: item.studentId, studentName: item.studentName,
      answerText: item.answerText ?? '', fileName: item.fileFileName,
      fileMimeType: item.fileMimeType,
      fileUrl: item.fileObjectKey ? (await storage.createReadUrl(item.fileObjectKey, 60 * 60)).url : null,
      submittedAt: item.submittedAt, updatedAt: item.updatedAt,
      comments: comments.filter((comment) => comment.submissionId === item.id),
    })))
    const ownSubmissions = auth.session.role === 'student' ? responseCards.filter((item) => item.studentId === auth.session.id) : []
    return NextResponse.json({
      problems: await Promise.all(problems.map(async (item) => ({
        id: item.id, prompt: item.prompt, imageUrl: await imageUrl(item, storage),
        imageFileName: item.imageFileName, updatedAt: item.updatedAt, teacherName: ownerName.get(item.teacherId) ?? 'Giáo viên',
        targetClassroomIds: auth.session.role === 'teacher' ? parseTargetClassroomIds(item.targetClassroomIds) : undefined,
      }))),
      problem: problem ? {
        id: problem.id,
        prompt: problem.prompt,
        imageUrl: await imageUrl(problem, storage),
        imageFileName: problem.imageFileName,
        updatedAt: problem.updatedAt,
        teacherName: ownerName.get(problem.teacherId) ?? 'Giáo viên',
        targetClassroomIds: auth.session.role === 'teacher' ? parseTargetClassroomIds(problem.targetClassroomIds) : undefined,
      } : null,
      submission: ownSubmissions.at(-1) ?? null,
      submissions: ownSubmissions,
      responses: responseCards,
      canEditProblem: Boolean(problem && (auth.session.role === 'admin' || auth.session.role === 'teacher')),
      canDeleteProblem: Boolean(problem && (auth.session.role === 'admin' || auth.session.role === 'teacher' && problem.teacherId === auth.session.id)),
      submissionCount: submittedWork?.total ?? 0,
      problemLocked: (submittedWork?.total ?? 0) > 0,
      canSubmit: auth.session.role === 'student',
      availableClassrooms,
      viewerId: auth.session.id,
    })
  } catch {
    return error('Chưa tải được đề bài. Hãy thử lại.', 503)
  }
}

export async function POST(request: Request, context: RouteContext) {
  const { lessonKey } = await context.params
  if (!isCoreLessonKey(lessonKey)) return error('Không tìm thấy hình khối.', 404)
  if (isPublicPreview()) return error('Bản xem trước không lưu bài.', 403)
  const auth = await requireLearningRole('student')
  if (!auth.ok) return error('Chỉ học sinh mới nộp bài.', auth.status)
  if (!isDbConfigured()) return error('Database chưa cấu hình.', 503)
  const payload = await request.json().catch(() => null)
  const problemId = typeof payload?.problemId === 'string' ? payload.problemId : ''
  const assignmentId = typeof payload?.assignmentId === 'string' ? payload.assignmentId : null
  const mimeType = typeof payload?.mimeType === 'string' ? payload.mimeType : ''
  const byteSize = Number(payload?.byteSize)
  const fileName = typeof payload?.fileName === 'string' ? payload.fileName : ''
  if (!problemId || !fileName || fileName.length > 255 || !validAnswerMetadata(mimeType, byteSize)) {
    return error('Ảnh JPG, PNG, WebP, GIF, AVIF, BMP hoặc PDF tối đa 10 MB; video MP4 tối đa 50 MB.', 400)
  }
  const access = await listStudentProblems(auth.session.id, lessonKey, assignmentId)
  if (access.forbidden) return error('Bài giao không thuộc tài khoản học sinh này.', 403)
  if (!access.problems.some((item) => item.id === problemId)) return error('Không tìm thấy đề bài.', 404)
  try {
    const objectKey = `real-world/${auth.session.id}/${lessonKey}/answer/${crypto.randomUUID()}-${validFileName(fileName)}`
    const uploadIntent = await getPracticalMediaStorage().createUploadIntent({ objectKey, mimeType, byteSize })
    return NextResponse.json({ objectKey, uploadIntent })
  } catch {
    return error('Chưa chuẩn bị được tệp tải lên. Em hãy thử lại.', 503)
  }
}

export async function PUT(request: Request, context: RouteContext) {
  const { lessonKey } = await context.params
  if (!isCoreLessonKey(lessonKey)) return error('Không tìm thấy hình khối.', 404)
  if (isPublicPreview()) return error('Bản xem trước không lưu bài.', 403)
  const auth = await requireLearningRole()
  if (!auth.ok) return error('Bạn cần đăng nhập để lưu bài.', auth.status)
  if (!isDbConfigured()) return error('Database chưa cấu hình.', 503)
  const form = await request.formData().catch(() => null)
  if (!form) return error('Dữ liệu chưa hợp lệ.', 400)
  const storage = getPracticalMediaStorage()
  const now = Math.floor(Date.now() / 1000)

  if (auth.session.role === 'teacher' || auth.session.role === 'admin') {
    const prompt = String(form.get('prompt') ?? '').trim()
    const image = uploadedFile(form.get('questionImage'))
    if (prompt.length < 10 || prompt.length > 4000) return error('Đề bài cần từ 10 đến 4.000 ký tự.', 400)
    const requestedId = String(form.get('problemId') ?? '')
    const create = auth.session.role === 'teacher' && form.get('action') === 'create'
    const ownProblems = auth.session.role === 'teacher' ? await listTeacherProblems(auth.session.id, lessonKey) : []
    const problems = create || !requestedId && auth.session.role === 'teacher'
      ? ownProblems : await listSharedProblems(lessonKey)
    if (auth.session.role === 'admin' && !requestedId) return error('Hãy chọn đề cần sửa.', 400)
    const existing = create ? null : requestedId
      ? problems.find((item) => item.id === requestedId) ?? null
      : problems[0] ?? null
    if (requestedId && !existing && !create) return error('Không tìm thấy đề bài.', 404)
    if (!image && !existing) return error('Hãy thêm một hình cho đề bài.', 400)
    let newKey: string | null = null
    const savedProblemId = existing?.id ?? crypto.randomUUID()
    try {
      if (image) {
        const bytes = await checkedFile(image, 'question')
        newKey = `real-world/${auth.session.id}/${lessonKey}/question/${crypto.randomUUID()}-${validFileName(image.name)}`
        await storage.put(newKey, bytes, image.type)
      }
      if (existing) {
        const changed = await db.update(realWorldProblems).set({
          prompt,
          targetClassroomIds: null,
          imageObjectKey: newKey ?? existing.imageObjectKey,
          imageMimeType: image?.type ?? existing.imageMimeType,
          imageFileName: image?.name ?? existing.imageFileName,
          updatedAt: now,
        }).where(and(eq(realWorldProblems.id, existing.id), isNull(realWorldProblems.deletedAt)))
          .returning({ id: realWorldProblems.id })
        if (!changed.length) {
          if (newKey) await storage.delete(newKey).catch(() => undefined)
          return error('Không tìm thấy đề bài.', 404)
        }
      } else {
        await db.insert(realWorldProblems).values({
          id: savedProblemId, teacherId: auth.session.id, lessonKey, prompt,
          targetClassroomIds: null,
          imageObjectKey: newKey!, imageMimeType: image!.type, imageFileName: image!.name,
          sortOrder: Math.max(0, ...problems.map((item) => item.sortOrder)) + 1,
          createdAt: now, updatedAt: now,
        })
      }
      if (newKey && existing?.imageObjectKey && !existing.imageObjectKey.startsWith('public:')) {
        await drainObjectStorageDeletionOutbox({ storage, objectKeys: [existing.imageObjectKey] }).catch(() => undefined)
      }
      return NextResponse.json({ saved: true, problemId: savedProblemId })
    } catch (reason) {
      if (newKey) await storage.delete(newKey).catch(() => undefined)
      return error(reason instanceof Error ? reason.message : 'Chưa lưu được đề bài.', 400)
    }
  }

  if (auth.session.role !== 'student') return error('Tài khoản này không thể nộp bài.', 403)
  const assignmentId = String(form.get('assignmentId') ?? '') || null
  const found = await listStudentProblems(auth.session.id, lessonKey, assignmentId)
  if (found.forbidden) return error('Bài giao không thuộc tài khoản học sinh này.', 403)
  const problems = found.problems
  const requestedId = String(form.get('problemId') ?? '')
  const problem = requestedId ? problems.find((item) => item.id === requestedId) : problems[0]
  if (!problem) return error('Giáo viên chưa cung cấp đề bài.', 404)
  const attribution = await resolveAssessmentAttribution({ studentId: auth.session.id, assignmentId })
  const submissionId = String(form.get('submissionId') ?? '')
  const [existing] = submissionId ? await db.select().from(realWorldProblemSubmissions).where(and(
    eq(realWorldProblemSubmissions.id, submissionId),
    eq(realWorldProblemSubmissions.problemId, problem.id),
    eq(realWorldProblemSubmissions.studentId, auth.session.id),
  )).limit(1) : []
  if (submissionId && !existing) return error('Không tìm thấy bài làm của em.', 404)
  const answerText = String(form.get('answerText') ?? '').trim()
  const file = uploadedFile(form.get('answerFile'))
  const uploadedObjectKey = String(form.get('uploadedObjectKey') ?? '')
  const uploadedMimeType = String(form.get('uploadedMimeType') ?? '')
  const uploadedFileName = String(form.get('uploadedFileName') ?? '')
  const uploadedByteSize = Number(form.get('uploadedByteSize'))
  const removeFile = form.get('removeFile') === 'true'
  if (answerText.length > 12000) return error('Bài trả lời tối đa 12.000 ký tự.', 400)
  if (file && uploadedObjectKey) return error('Chỉ chọn một tệp bài làm.', 400)
  if (!answerText && !file && !uploadedObjectKey && (removeFile || !existing?.fileObjectKey)) return error('Hãy nhập câu trả lời hoặc chọn tệp bài làm.', 400)
  let newKey: string | null = null
  try {
    if (file) {
      const bytes = await checkedFile(file, 'answer')
      newKey = `real-world/${auth.session.id}/${lessonKey}/answer/${crypto.randomUUID()}-${validFileName(file.name)}`
      await storage.put(newKey, bytes, file.type)
    } else if (uploadedObjectKey) {
      const prefix = `real-world/${auth.session.id}/${lessonKey}/answer/`
      if (!uploadedObjectKey.startsWith(prefix) || uploadedFileName.length === 0 || uploadedFileName.length > 255 || !validAnswerMetadata(uploadedMimeType, uploadedByteSize)) {
        return error('Tệp bài làm chưa hợp lệ.', 400)
      }
      const metadata = await storage.head(uploadedObjectKey)
      const signature = await storage.getRange(uploadedObjectKey, 0, 12)
      if (!metadata || metadata.byteSize !== uploadedByteSize || metadata.contentType !== uploadedMimeType || !signature || !validSignature(signature, uploadedMimeType)) {
        return error('Tệp tải lên chưa hoàn tất hoặc không đúng định dạng.', 400)
      }
      const [used] = await db.select({ id: realWorldProblemSubmissions.id }).from(realWorldProblemSubmissions)
        .where(eq(realWorldProblemSubmissions.fileObjectKey, uploadedObjectKey)).limit(1)
      if (used && used.id !== existing?.id) return error('Tệp này đã thuộc một bài làm khác.', 409)
      newKey = uploadedObjectKey
    }
    const fileObjectKey = newKey ?? (removeFile ? null : existing?.fileObjectKey ?? null)
    const fileMimeType = file?.type ?? (newKey ? uploadedMimeType : removeFile ? null : existing?.fileMimeType ?? null)
    const fileFileName = file?.name ?? (newKey ? uploadedFileName : removeFile ? null : existing?.fileFileName ?? null)
    const fileByteSize = file?.size ?? (newKey ? uploadedByteSize : removeFile ? null : existing?.fileByteSize ?? null)
    if (existing) {
      await db.update(realWorldProblemSubmissions).set({ answerText, fileObjectKey, fileMimeType, fileFileName, fileByteSize, updatedAt: now })
        .where(eq(realWorldProblemSubmissions.id, existing.id))
    } else {
      const [latest] = await db.select({ createdAtMs: max(realWorldProblemSubmissions.createdAtMs) })
        .from(realWorldProblemSubmissions).where(eq(realWorldProblemSubmissions.problemId, problem.id))
      await db.insert(realWorldProblemSubmissions).values({
        id: crypto.randomUUID(), problemId: problem.id, studentId: auth.session.id, assignmentId,
        classroomIdAtSubmission: attribution.classroomId,
        answerText, fileObjectKey, fileMimeType, fileFileName, fileByteSize,
        createdAtMs: Math.max(Date.now(), (latest?.createdAtMs ?? 0) + 1), submittedAt: now, updatedAt: now,
      })
    }
    if ((newKey || removeFile) && existing?.fileObjectKey) {
      await drainObjectStorageDeletionOutbox({ storage, objectKeys: [existing.fileObjectKey] }).catch(() => undefined)
    }
    return NextResponse.json({ saved: true })
  } catch (reason) {
    if (newKey) await storage.delete(newKey).catch(() => undefined)
    return error(reason instanceof Error ? reason.message : 'Chưa nộp được bài.', 400)
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const { lessonKey } = await context.params
  if (!isCoreLessonKey(lessonKey)) return error('Không tìm thấy hình khối.', 404)
  if (isPublicPreview()) return error('Bản xem trước không xoá bài.', 403)
  const auth = await requireLearningRole()
  if (!auth.ok) return error('Bạn cần đăng nhập để xoá.', auth.status)
  if (!isDbConfigured()) return error('Database chưa cấu hình.', 503)
  const payload = await request.json().catch(() => null)
  if (auth.session.role === 'teacher' || auth.session.role === 'admin') {
    const problemId = typeof payload?.problemId === 'string' ? payload.problemId : ''
    if (!problemId && payload?.submissionId) return error('Tài khoản này không thể xoá bài làm của học sinh.', 403)
    if (!problemId) return error('Chưa chọn đề cần xoá.', 400)
    const deleted = await db.update(realWorldProblems).set({ deletedAt: Math.floor(Date.now() / 1000) })
      .where(and(eq(realWorldProblems.id, problemId), eq(realWorldProblems.lessonKey, lessonKey),
        isNull(realWorldProblems.deletedAt),
        auth.session.role === 'teacher' ? eq(realWorldProblems.teacherId, auth.session.id) : undefined,
      )).returning({ id: realWorldProblems.id })
    if (!deleted.length) return error('Không tìm thấy đề bài hoặc bạn không có quyền xoá.', 404)
    return NextResponse.json({ deleted: true })
  }
  if (auth.session.role !== 'student') return error('Tài khoản này không thể xoá bài.', 403)
  const submissionId = typeof payload?.submissionId === 'string' ? payload.submissionId : ''
  const uploadedObjectKey = typeof payload?.uploadedObjectKey === 'string' ? payload.uploadedObjectKey : ''
  const assignmentId = typeof payload?.assignmentId === 'string' ? payload.assignmentId : null
  if (!submissionId && uploadedObjectKey) {
    if (!uploadedObjectKey.startsWith(`real-world/${auth.session.id}/${lessonKey}/answer/`)) return error('Không tìm thấy tệp của em.', 404)
    const [used] = await db.select({ id: realWorldProblemSubmissions.id }).from(realWorldProblemSubmissions)
      .where(eq(realWorldProblemSubmissions.fileObjectKey, uploadedObjectKey)).limit(1)
    if (used) return error('Tệp đã thuộc một bài làm.', 409)
    await getPracticalMediaStorage().delete(uploadedObjectKey).catch(() => undefined)
    return NextResponse.json({ deleted: true })
  }
  if (!submissionId) return error('Chưa chọn bài làm cần xoá.', 400)
  const access = await listStudentProblems(auth.session.id, lessonKey, assignmentId)
  if (access.forbidden) return error('Bài giao không thuộc tài khoản học sinh này.', 403)
  const [target] = await db.select({
    id: realWorldProblemSubmissions.id,
    fileObjectKey: realWorldProblemSubmissions.fileObjectKey,
  }).from(realWorldProblemSubmissions)
    .innerJoin(realWorldProblems, eq(realWorldProblemSubmissions.problemId, realWorldProblems.id))
    .where(and(
      eq(realWorldProblemSubmissions.id, submissionId),
      eq(realWorldProblemSubmissions.studentId, auth.session.id),
      eq(realWorldProblems.lessonKey, lessonKey),
      inArray(realWorldProblems.id, access.problems.map((item) => item.id)),
    )).limit(1)
  if (!target) return error('Không tìm thấy bài làm của em.', 404)
  await db.delete(realWorldProblemSubmissions).where(eq(realWorldProblemSubmissions.id, target.id))
  if (target.fileObjectKey) {
    await drainObjectStorageDeletionOutbox({ storage: getPracticalMediaStorage(), objectKeys: [target.fileObjectKey] }).catch(() => undefined)
  }
  return NextResponse.json({ deleted: true })
}
