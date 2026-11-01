import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import JSZip from 'jszip'
import { NextResponse } from 'next/server'
import { requireLearningRole } from '@/lib/learningAuth'
import teacherDocxBank from '../../../../../../../data/teacher-docx-bank-2026-10-28.json'
import { TEACHER_DOCX_REVIEWED_SOURCE } from '@/modules/assessment/domain/teacherDocxReviewedCorrections'

export const runtime = 'nodejs'

export async function GET(_request: Request, context: { params: Promise<{ questionId: string; mediaIndex: string }> }) {
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Cần đăng nhập.' }, { status: auth.status })
  if (auth.session.role !== 'teacher' && auth.session.role !== 'admin') {
    return NextResponse.json({ error: 'Chỉ Teacher/Admin mới xem được ảnh nguồn.' }, { status: 403 })
  }

  const { questionId, mediaIndex } = await context.params
  const question = TEACHER_DOCX_REVIEWED_SOURCE.questions.find((item) => item.id === questionId)
    ?? teacherDocxBank.questions.find((item) => item.id === questionId)
  const index = Number(mediaIndex)
  const media = Number.isSafeInteger(index) && index >= 0 ? question?.sourceMedia[index] : null
  if (!question || !media || !['image/png', 'image/jpeg'].includes(media.mimeType)) {
    return NextResponse.json({ error: 'Không có ảnh nguồn phù hợp.' }, { status: 404 })
  }

  try {
    const sourceDir = process.env.TEACHER_DOCX_SOURCE_DIR || join(homedir(), 'Downloads')
    const bytes = await readFile(join(sourceDir, question.sourceFile))
    if (createHash('sha256').update(bytes).digest('hex') !== question.sourceSha256) {
      return NextResponse.json({ error: 'File Word nguồn đã thay đổi.' }, { status: 409 })
    }
    const zip = await JSZip.loadAsync(bytes)
    const part = zip.file(media.part.replace(/^\//, ''))
    if (!part) return NextResponse.json({ error: 'Không tìm thấy ảnh trong file Word.' }, { status: 404 })
    const imageBytes = await part.async('nodebuffer')
    if (createHash('sha256').update(imageBytes).digest('hex') !== media.sha256) {
      return NextResponse.json({ error: 'Ảnh nguồn đã thay đổi.' }, { status: 409 })
    }
    return new NextResponse(new Uint8Array(imageBytes), {
      headers: { 'Content-Type': media.mimeType, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
    })
  } catch {
    return NextResponse.json({ error: 'File Word nguồn không có trên máy chủ này.' }, { status: 404 })
  }
}
