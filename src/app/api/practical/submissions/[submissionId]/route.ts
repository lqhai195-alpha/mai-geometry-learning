import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireLearningRole } from '@/lib/learningAuth'
import { deletePracticalSubmission } from '@/modules/practical-project/application/submissionService'
import { withCommentMediaUrls } from '@/modules/practical-project/application/commentMedia'
import { getPracticalMediaStorage } from '@/modules/practical-project/infrastructure/mediaStorageFactory'
import { getPracticalSubmissionAccess, getPracticalSubmissionDetail, markPracticalAttemptViewed, updatePracticalPostNote } from '@/modules/practical-project/infrastructure/practicalRepository'

export const runtime = 'nodejs'

const editSchema = z.object({ note: z.string().trim().max(1000).nullable() })

export async function GET(_request: Request, context: { params: Promise<{ submissionId: string }> }) {
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  const { submissionId } = await context.params
  const access = await getPracticalSubmissionAccess(submissionId, auth.session)
  if (!access) return NextResponse.json({ error: 'Không tìm thấy bài thực hành.' }, { status: 404 })
  const detail = await getPracticalSubmissionDetail(submissionId)
  if (auth.session.role === 'teacher' && access.submission.latestAttemptId) {
    await markPracticalAttemptViewed(access.submission.latestAttemptId)
  }
  const storage = getPracticalMediaStorage()
  const assets = await Promise.all(detail.assets.map(async (asset) => ({
    id: asset.id,
    attemptId: asset.attemptId,
    kind: asset.assetKind,
    fileName: asset.originalFileName,
    mimeType: asset.mimeType,
    byteSize: asset.byteSize,
    ...(await storage.createReadUrl(asset.objectKey, 60 * 60)),
  })))
  return NextResponse.json({
    submission: access.submission,
    studentName: access.studentName,
    activityTitle: access.activityTitle,
    lessonKey: access.lessonKey,
    activityKey: access.activityKey,
    attempts: detail.attempts,
    assets,
    comments: await withCommentMediaUrls(detail.comments, storage),
  })
}

export async function PATCH(request: Request, context: { params: Promise<{ submissionId: string }> }) {
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới sửa được bài đăng của mình.' }, { status: auth.status })
  const { submissionId } = await context.params
  const parsed = editSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Nội dung bài đăng chưa hợp lệ.' }, { status: 400 })
  const result = await updatePracticalPostNote({ submissionId, studentId: auth.session.id, note: parsed.data.note })
  if (!result) return NextResponse.json({ error: 'Không tìm thấy bài đăng.' }, { status: 404 })
  return NextResponse.json({ ok: true, ...result })
}

export async function DELETE(_request: Request, context: { params: Promise<{ submissionId: string }> }) {
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới xoá được bài đăng của mình.' }, { status: auth.status })
  const { submissionId } = await context.params
  try {
    return NextResponse.json(await deletePracticalSubmission({
      submissionId,
      studentId: auth.session.id,
      storage: getPracticalMediaStorage(),
    }))
  } catch (error) {
    if (error instanceof Error && error.message === 'PRACTICAL_SUBMISSION_NOT_FOUND') {
      return NextResponse.json({ error: 'Không tìm thấy bài đăng.' }, { status: 404 })
    }
    console.error('[practical] delete post failed')
    return NextResponse.json({ error: 'Chưa xoá được bài đăng. Bài đăng vẫn được giữ nguyên.' }, { status: 500 })
  }
}
