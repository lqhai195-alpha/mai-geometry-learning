import { NextResponse } from 'next/server'
import { isDbConfigured } from '@/db/client'
import { requireLearningRole } from '@/lib/learningAuth'
import { listManagedClassroomExamSummaries } from '@/modules/assessment/infrastructure/managementExamRepository'

export const runtime = 'nodejs'

export async function GET() {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) {
    return NextResponse.json({ error: 'Tài khoản không có quyền xem bài kiểm tra.' }, { status: auth.ok ? 403 : auth.status })
  }

  try {
    return NextResponse.json({ exams: await listManagedClassroomExamSummaries(auth.session) })
  } catch (error) {
    console.error('[management] exam summaries failed:', error)
    return NextResponse.json({ error: 'Chưa tải được danh sách bài kiểm tra.' }, { status: 500 })
  }
}
