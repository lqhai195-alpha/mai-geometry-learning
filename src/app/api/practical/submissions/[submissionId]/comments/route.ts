import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireLearningRole } from '@/lib/learningAuth'
import { withCommentMediaUrls } from '@/modules/practical-project/application/commentMedia'
import { matchesMagicBytes } from '@/modules/practical-project/application/submissionService'
import { MAX_PRACTICAL_IMAGE_BYTES, PracticalDomainError, practicalAssetKind } from '@/modules/practical-project/domain/practicalProject'
import { getPracticalMediaStorage } from '@/modules/practical-project/infrastructure/mediaStorageFactory'
import { addPracticalComment, getPracticalSubmissionAccess, getPracticalSubmissionDetail } from '@/modules/practical-project/infrastructure/practicalRepository'

export const runtime = 'nodejs'

const schema = z.object({ attemptId: z.string().uuid(), body: z.string().max(1200) })
const MAX_COMMENT_VIDEO_BYTES = 20 * 1024 * 1024

export async function GET(_request: Request, context: { params: Promise<{ submissionId: string }> }) {
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  const { submissionId } = await context.params
  if (!await getPracticalSubmissionAccess(submissionId, auth.session)) return NextResponse.json({ error: 'Không tìm thấy bài thực hành.' }, { status: 404 })
  return NextResponse.json({ comments: await withCommentMediaUrls((await getPracticalSubmissionDetail(submissionId)).comments, getPracticalMediaStorage()) })
}

export async function POST(request: Request, context: { params: Promise<{ submissionId: string }> }) {
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  const { submissionId } = await context.params
  if (!await getPracticalSubmissionAccess(submissionId, auth.session)) return NextResponse.json({ error: 'Không tìm thấy bài thực hành.' }, { status: 404 })
  const isMultipart = request.headers.get('content-type')?.startsWith('multipart/form-data')
  if (isMultipart && Number(request.headers.get('content-length')) > MAX_COMMENT_VIDEO_BYTES + 1024 * 1024) {
    return NextResponse.json({ error: 'Video bình luận không được vượt quá 20 MB.' }, { status: 413 })
  }
  const form = isMultipart ? await request.formData().catch(() => null) : null
  const file = form?.get('media')
  const parsed = schema.safeParse(isMultipart ? { attemptId: form?.get('attemptId'), body: form?.get('body') } : await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Nhận xét không hợp lệ.' }, { status: 400 })
  if (file != null && !(file instanceof File)) return NextResponse.json({ error: 'Tệp đính kèm không hợp lệ.' }, { status: 400 })
  if (!parsed.data.body.trim() && !file) return NextResponse.json({ error: 'Em hãy viết bình luận hoặc chọn ảnh/video.' }, { status: 400 })
  const detail = await getPracticalSubmissionDetail(submissionId)
  if (!detail.attempts.some((attempt) => attempt.id === parsed.data.attemptId)) return NextResponse.json({ error: 'Không tìm thấy lần nộp.' }, { status: 404 })
  const kind = file ? practicalAssetKind(file.type) : null
  if (file && (!kind || file.size === 0 || file.size > (kind === 'image' ? MAX_PRACTICAL_IMAGE_BYTES : MAX_COMMENT_VIDEO_BYTES))) {
    return NextResponse.json({ error: 'Chỉ nhận ảnh tối đa 5 MB hoặc video MP4 tối đa 20 MB.' }, { status: 400 })
  }
  const storage = file ? getPracticalMediaStorage() : null
  const objectKey = file ? `practical/comments/${submissionId}/${crypto.randomUUID()}` : null
  let saved = false
  try {
    if (file && storage && objectKey) {
      const bytes = new Uint8Array(await file.arrayBuffer())
      if (!matchesMagicBytes(file.type, bytes.subarray(0, 32))) return NextResponse.json({ error: 'Nội dung tệp không khớp với định dạng ảnh/video.' }, { status: 400 })
      await storage.put(objectKey, bytes, file.type)
    }
    const comment = await addPracticalComment({
      submissionId, attemptId: parsed.data.attemptId, actorId: auth.session.id, body: parsed.data.body,
      ...(file && kind && objectKey ? { media: { objectKey, kind, mimeType: file.type, fileName: file.name.slice(0, 180) } } : {}),
    })
    saved = true
    return NextResponse.json({ comment }, { status: 201 })
  } catch (error) {
    if (!saved && storage && objectKey) await storage.delete(objectKey).catch(() => undefined)
    if (error instanceof PracticalDomainError) return NextResponse.json({ error: error.message, code: error.code }, { status: 400 })
    throw error
  }
}
