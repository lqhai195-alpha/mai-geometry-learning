import { NextResponse } from 'next/server'
import { requireLearningRole } from '@/lib/learningAuth'
import { getPracticalMediaStorage } from '@/modules/practical-project/infrastructure/mediaStorageFactory'
import { getPracticalSubmissionAccess, getPracticalSubmissionDetail, markPracticalAttemptViewed } from '@/modules/practical-project/infrastructure/practicalRepository'

export const runtime = 'nodejs'

export async function GET(_request: Request, context: { params: Promise<{ submissionId: string }> }) {
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  const { submissionId } = await context.params
  const access = await getPracticalSubmissionAccess(submissionId, auth.session)
  if (!access) return NextResponse.json({ error: 'Không tìm thấy bài thực hành.' }, { status: 404 })
  const detail = await getPracticalSubmissionDetail(submissionId)
  if (auth.session.role !== 'student' && access.submission.latestAttemptId) {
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
    ...(await storage.createReadUrl(asset.objectKey)),
  })))
  return NextResponse.json({
    submission: access.submission,
    studentName: access.studentName,
    activityTitle: access.activityTitle,
    lessonKey: access.lessonKey,
    activityKey: access.activityKey,
    attempts: detail.attempts,
    assets,
    comments: detail.comments,
  })
}
