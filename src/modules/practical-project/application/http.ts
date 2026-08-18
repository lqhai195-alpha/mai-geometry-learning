import { NextResponse } from 'next/server'
import { z } from 'zod'
import { PracticalDomainError } from '../domain/practicalProject'

export const practicalSubmissionRequestSchema = z.object({
  activityVersionId: z.string().min(1).max(120),
  assignmentId: z.string().uuid().nullable().optional(),
  checklist: z.record(z.string(), z.boolean()),
  studentNote: z.string().trim().max(1000).nullable().optional(),
  assets: z.array(z.object({
    name: z.string().min(1).max(180),
    mimeType: z.string().min(1).max(80),
    byteSize: z.number().int().positive(),
    durationSeconds: z.number().positive().max(600).nullable().optional(),
  })).min(1).max(5),
})

export function practicalApiError(error: unknown) {
  if (error instanceof PracticalDomainError) return NextResponse.json({ error: error.message, code: error.code }, { status: 409 })
  if (error instanceof Error && error.message === 'PRACTICAL_ACTIVITY_NOT_FOUND') return NextResponse.json({ error: 'Không tìm thấy hoạt động thực hành.' }, { status: 404 })
  if (error instanceof Error && error.message === 'PRACTICAL_RETRY_MEDIA_MISMATCH') return NextResponse.json({ error: 'Lần tải trước đang dở. Hãy chọn lại đúng các tệp cũ để tiếp tục.' }, { status: 409 })
  if (error instanceof Error && error.message.includes('CONFIG')) return NextResponse.json({ error: 'Kho lưu trữ bài thực hành chưa sẵn sàng.' }, { status: 503 })
  console.error('[practical] request failed:', error)
  return NextResponse.json({ error: 'Chưa xử lý được bài thực hành. Hãy thử lại.' }, { status: 500 })
}
