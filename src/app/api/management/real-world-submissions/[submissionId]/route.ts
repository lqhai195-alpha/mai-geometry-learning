import { NextResponse } from 'next/server'
import { asc, eq } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { learningUsers, realWorldProblemComments, realWorldProblems, realWorldProblemSubmissions } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { getPracticalMediaStorage } from '@/modules/practical-project/infrastructure/mediaStorageFactory'

export const runtime = 'nodejs'

export async function GET(_request: Request, context: { params: Promise<{ submissionId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) {
    return NextResponse.json({ error: 'Bạn không có quyền xem bài làm.' }, { status: auth.ok ? 403 : auth.status })
  }
  const { submissionId } = await context.params
  try {
    const [submission] = await db.select({
      id: realWorldProblemSubmissions.id,
      studentId: realWorldProblemSubmissions.studentId,
      studentName: learningUsers.name,
      problemId: realWorldProblems.id,
      teacherId: realWorldProblems.teacherId,
      lessonKey: realWorldProblems.lessonKey,
      prompt: realWorldProblems.prompt,
      imageObjectKey: realWorldProblems.imageObjectKey,
      imageFileName: realWorldProblems.imageFileName,
      answerText: realWorldProblemSubmissions.answerText,
      fileObjectKey: realWorldProblemSubmissions.fileObjectKey,
      fileMimeType: realWorldProblemSubmissions.fileMimeType,
      fileName: realWorldProblemSubmissions.fileFileName,
      submittedAt: realWorldProblemSubmissions.submittedAt,
      updatedAt: realWorldProblemSubmissions.updatedAt,
    }).from(realWorldProblemSubmissions)
      .innerJoin(realWorldProblems, eq(realWorldProblemSubmissions.problemId, realWorldProblems.id))
      .innerJoin(learningUsers, eq(realWorldProblemSubmissions.studentId, learningUsers.id))
      .where(eq(realWorldProblemSubmissions.id, submissionId)).limit(1)
    if (!submission || auth.session.role === 'teacher' && submission.teacherId !== auth.session.id) {
      return NextResponse.json({ error: 'Không tìm thấy bài làm.' }, { status: 404 })
    }
    const comments = await db.select({
      id: realWorldProblemComments.id,
      authorName: learningUsers.name,
      authorRole: learningUsers.role,
      body: realWorldProblemComments.body,
      createdAt: realWorldProblemComments.createdAt,
    }).from(realWorldProblemComments)
      .innerJoin(learningUsers, eq(realWorldProblemComments.authorId, learningUsers.id))
      .where(eq(realWorldProblemComments.submissionId, submissionId))
      .orderBy(asc(realWorldProblemComments.createdAt), asc(realWorldProblemComments.id))
    const storage = getPracticalMediaStorage()
    const imageUrl = submission.imageObjectKey.startsWith('public:')
      ? submission.imageObjectKey.slice('public:'.length)
      : (await storage.createReadUrl(submission.imageObjectKey, 60 * 60)).url
    const fileUrl = submission.fileObjectKey
      ? (await storage.createReadUrl(submission.fileObjectKey, 60 * 60)).url : null
    return NextResponse.json({
      submission: {
        id: submission.id,
        studentId: submission.studentId,
        studentName: submission.studentName,
        teacherId: submission.teacherId,
        lessonKey: submission.lessonKey,
        problemId: submission.problemId,
        prompt: submission.prompt,
        imageUrl,
        imageFileName: submission.imageFileName,
        answerText: submission.answerText ?? '',
        fileUrl,
        fileMimeType: submission.fileMimeType,
        fileName: submission.fileName,
        submittedAt: submission.submittedAt,
        updatedAt: submission.updatedAt,
      },
      comments,
    })
  } catch (error) {
    console.error('[management] real-world submission detail failed:', error)
    return NextResponse.json({ error: 'Chưa tải được chi tiết bài làm.' }, { status: 500 })
  }
}
