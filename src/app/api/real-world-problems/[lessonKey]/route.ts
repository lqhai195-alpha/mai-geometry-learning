import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { isPublicPreview } from '@/core/config/appMode'
import { db, isDbConfigured } from '@/db/client'
import { realWorldProblems, realWorldProblemSubmissions } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { isCoreLessonKey } from '@/modules/curriculum/domain/lesson'
import { resolveAssessmentAttribution } from '@/modules/assessment/infrastructure/assessmentAttribution'
import { studentCanAccessAssignment } from '@/modules/classroom/infrastructure/studentAssignmentAccess'
import { getPracticalMediaStorage } from '@/modules/practical-project/infrastructure/mediaStorageFactory'
import { drainObjectStorageDeletionOutbox } from '@/modules/practical-project/infrastructure/objectDeletionOutbox'

export const runtime = 'nodejs'

type RouteContext = { params: Promise<{ lessonKey: string }> }
type Problem = typeof realWorldProblems.$inferSelect

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status })
}

function uploadedFile(value: FormDataEntryValue | null): File | null {
  return value && typeof value !== 'string' && value.size > 0 ? value : null
}

function validFileName(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]/g, '-').slice(-80) || 'bai-lam'
}

async function checkedFile(file: File, kind: 'question' | 'answer') {
  const allowed = kind === 'question'
    ? ['image/jpeg', 'image/png', 'image/webp']
    : ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  const limit = kind === 'question' ? 5 * 1024 * 1024 : 10 * 1024 * 1024
  if (!allowed.includes(file.type) || file.size > limit) {
    throw new Error(kind === 'question' ? 'Hình đề bài phải là JPG, PNG hoặc WebP, tối đa 5 MB.' : 'Tệp bài làm phải là ảnh hoặc PDF, tối đa 10 MB.')
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end))
  const valid = file.type === 'image/jpeg' ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    : file.type === 'image/png' ? ascii(1, 4) === 'PNG'
      : file.type === 'image/webp' ? ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP'
        : ascii(0, 5) === '%PDF-'
  if (!valid) throw new Error('Nội dung tệp không khớp định dạng đã chọn.')
  return bytes
}

async function findTeacherProblem(teacherId: string, lessonKey: string): Promise<Problem | null> {
  const [problem] = await db.select().from(realWorldProblems).where(and(
    eq(realWorldProblems.teacherId, teacherId),
    eq(realWorldProblems.lessonKey, lessonKey),
  )).limit(1)
  return problem ?? null
}

async function findStudentProblem(studentId: string, lessonKey: string, assignmentId: string | null) {
  if (assignmentId && !await studentCanAccessAssignment({ studentId, assignmentId, lessonKey })) return { forbidden: true as const, problem: null }
  const attribution = await resolveAssessmentAttribution({ studentId, assignmentId })
  return { forbidden: false as const, problem: attribution.teacherId ? await findTeacherProblem(attribution.teacherId, lessonKey) : null }
}

export async function GET(request: Request, context: RouteContext) {
  const { lessonKey } = await context.params
  if (!isCoreLessonKey(lessonKey)) return error('Không tìm thấy hình khối.', 404)
  if (isPublicPreview()) return NextResponse.json({ problem: null, submission: null, canEditProblem: false, problemLocked: false, canSubmit: false })
  const auth = await requireLearningRole()
  if (!auth.ok) return error('Bạn cần đăng nhập để xem đề bài.', auth.status)
  if (!isDbConfigured()) return error('Database chưa cấu hình.', 503)
  const assignmentId = new URL(request.url).searchParams.get('assignmentId') || null
  try {
    let problem: Problem | null = null
    if (auth.session.role === 'student') {
      const found = await findStudentProblem(auth.session.id, lessonKey, assignmentId)
      if (found.forbidden) return error('Bài giao không thuộc tài khoản học sinh này.', 403)
      problem = found.problem
    } else if (auth.session.role === 'teacher') {
      problem = await findTeacherProblem(auth.session.id, lessonKey)
    }
    const storage = getPracticalMediaStorage()
    const [submission] = auth.session.role === 'student' && problem
      ? await db.select().from(realWorldProblemSubmissions).where(and(
          eq(realWorldProblemSubmissions.problemId, problem.id),
          eq(realWorldProblemSubmissions.studentId, auth.session.id),
        )).limit(1)
      : []
    const [submittedWork] = auth.session.role === 'teacher' && problem
      ? await db.select({ id: realWorldProblemSubmissions.id }).from(realWorldProblemSubmissions)
          .where(eq(realWorldProblemSubmissions.problemId, problem.id)).limit(1)
      : []
    return NextResponse.json({
      problem: problem ? {
        id: problem.id,
        prompt: problem.prompt,
        imageUrl: (await storage.createReadUrl(problem.imageObjectKey)).url,
        imageFileName: problem.imageFileName,
        updatedAt: problem.updatedAt,
      } : null,
      submission: submission ? {
        answerText: submission.answerText ?? '',
        fileName: submission.fileFileName,
        fileUrl: submission.fileObjectKey ? (await storage.createReadUrl(submission.fileObjectKey)).url : null,
        submittedAt: submission.submittedAt,
      } : null,
      canEditProblem: auth.session.role === 'teacher',
      problemLocked: Boolean(submittedWork),
      canSubmit: auth.session.role === 'student',
    })
  } catch {
    return error('Chưa tải được đề bài. Hãy thử lại.', 503)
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

  if (auth.session.role === 'teacher') {
    const prompt = String(form.get('prompt') ?? '').trim()
    const image = uploadedFile(form.get('questionImage'))
    if (prompt.length < 10 || prompt.length > 4000) return error('Đề bài cần từ 10 đến 4.000 ký tự.', 400)
    const existing = await findTeacherProblem(auth.session.id, lessonKey)
    if (!image && !existing) return error('Hãy thêm một hình cho đề bài.', 400)
    if (existing) {
      const [submittedWork] = await db.select({ id: realWorldProblemSubmissions.id }).from(realWorldProblemSubmissions)
        .where(eq(realWorldProblemSubmissions.problemId, existing.id)).limit(1)
      if (submittedWork) return error('Đề đã có bài nộp. Hãy giữ nguyên đề để bài làm của học sinh không bị lệch.', 409)
    }
    let newKey: string | null = null
    try {
      if (image) {
        const bytes = await checkedFile(image, 'question')
        newKey = `real-world/${auth.session.id}/${lessonKey}/question/${crypto.randomUUID()}-${validFileName(image.name)}`
        await storage.put(newKey, bytes, image.type)
      }
      if (existing) {
        await db.update(realWorldProblems).set({
          prompt,
          imageObjectKey: newKey ?? existing.imageObjectKey,
          imageMimeType: image?.type ?? existing.imageMimeType,
          imageFileName: image?.name ?? existing.imageFileName,
          updatedAt: now,
        }).where(eq(realWorldProblems.id, existing.id))
      } else {
        await db.insert(realWorldProblems).values({
          id: crypto.randomUUID(), teacherId: auth.session.id, lessonKey, prompt,
          imageObjectKey: newKey!, imageMimeType: image!.type, imageFileName: image!.name,
          createdAt: now, updatedAt: now,
        })
      }
      if (newKey && existing?.imageObjectKey) {
        await drainObjectStorageDeletionOutbox({ storage, objectKeys: [existing.imageObjectKey] }).catch(() => undefined)
      }
      return NextResponse.json({ saved: true })
    } catch (reason) {
      if (newKey) await storage.delete(newKey).catch(() => undefined)
      return error(reason instanceof Error ? reason.message : 'Chưa lưu được đề bài.', 400)
    }
  }

  if (auth.session.role !== 'student') return error('Tài khoản này không thể nộp bài.', 403)
  const assignmentId = String(form.get('assignmentId') ?? '') || null
  const found = await findStudentProblem(auth.session.id, lessonKey, assignmentId)
  if (found.forbidden) return error('Bài giao không thuộc tài khoản học sinh này.', 403)
  const problem = found.problem
  if (!problem) return error('Giáo viên chưa cung cấp đề bài.', 404)
  const [existing] = await db.select().from(realWorldProblemSubmissions).where(and(
    eq(realWorldProblemSubmissions.problemId, problem.id),
    eq(realWorldProblemSubmissions.studentId, auth.session.id),
  )).limit(1)
  const answerText = String(form.get('answerText') ?? '').trim()
  const file = uploadedFile(form.get('answerFile'))
  const removeFile = form.get('removeFile') === 'true'
  if (answerText.length > 12000) return error('Bài trả lời tối đa 12.000 ký tự.', 400)
  if (!answerText && !file && (removeFile || !existing?.fileObjectKey)) return error('Hãy nhập câu trả lời hoặc chọn tệp bài làm.', 400)
  let newKey: string | null = null
  try {
    if (file) {
      const bytes = await checkedFile(file, 'answer')
      newKey = `real-world/${auth.session.id}/${lessonKey}/answer/${crypto.randomUUID()}-${validFileName(file.name)}`
      await storage.put(newKey, bytes, file.type)
    }
    const fileObjectKey = newKey ?? (removeFile ? null : existing?.fileObjectKey ?? null)
    const fileMimeType = file?.type ?? (removeFile ? null : existing?.fileMimeType ?? null)
    const fileFileName = file?.name ?? (removeFile ? null : existing?.fileFileName ?? null)
    const fileByteSize = file?.size ?? (removeFile ? null : existing?.fileByteSize ?? null)
    if (existing) {
      await db.update(realWorldProblemSubmissions).set({ answerText, fileObjectKey, fileMimeType, fileFileName, fileByteSize, submittedAt: now, updatedAt: now })
        .where(eq(realWorldProblemSubmissions.id, existing.id))
    } else {
      await db.insert(realWorldProblemSubmissions).values({
        id: crypto.randomUUID(), problemId: problem.id, studentId: auth.session.id, assignmentId,
        answerText, fileObjectKey, fileMimeType, fileFileName, fileByteSize, submittedAt: now, updatedAt: now,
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
