import { NextResponse } from 'next/server'
import { isDbConfigured } from '@/db/client'
import { requireLearningRole } from '@/lib/learningAuth'
import { getStudentLearningRecord } from '@/modules/learning/infrastructure/studentLearningRecordRepository'

export const runtime = 'nodejs'

export async function GET() {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok || auth.session.role !== 'student') {
    return NextResponse.json({ error: 'Chỉ học sinh được xem hồ sơ học tập của chính mình.' }, { status: auth.status })
  }

  const record = await getStudentLearningRecord(auth.session.id)
  return NextResponse.json({ record })
}
