import { NextResponse } from 'next/server'
import { isDbConfigured } from '@/db/client'
import { requireLearningRole } from '@/lib/learningAuth'
import { assessmentSessionStartSchema } from '@/modules/assessment/domain/session'
import { startPracticeSession } from '@/modules/assessment/application/startPracticeSession'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới được bắt đầu bài đánh giá.' }, { status: auth.status })

  const parsed = assessmentSessionStartSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Yêu cầu bài đánh giá không hợp lệ.' }, { status: 400 })
  const result = await startPracticeSession({ studentId: auth.session.id, data: parsed.data })
  if (!result.ok) {
    return NextResponse.json({ error: result.error, ...(result.code ? { code: result.code } : {}), ...(result.activeSession ? { activeSession: result.activeSession } : {}) }, { status: result.status })
  }
  return NextResponse.json({ session: result.session, serverNow: Math.floor(Date.now() / 1000), ...(result.resumed ? { resumed: true } : {}) }, { status: result.resumed ? 200 : 201 })
}
