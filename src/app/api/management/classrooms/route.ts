import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isDbConfigured } from '@/db/client'
import { requireLearningRole } from '@/lib/learningAuth'
import { createClassroomForActor, listClassroomsForActor } from '@/modules/management/application/classroomService'
import { ManagementApplicationError } from '@/modules/management/application/errors'

export const runtime = 'nodejs'

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  academicYearId: z.string().min(1),
  gradeLevel: z.union([z.literal(7), z.literal(8), z.literal(9)]),
  teacherId: z.string().uuid().optional(),
  status: z.enum(['planning', 'active']).default('active'),
  enrollmentOpen: z.boolean().default(true),
})

export async function GET(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) {
    return NextResponse.json({ error: 'Tài khoản không có quyền xem lớp.' }, { status: auth.ok ? 403 : auth.status })
  }
  const academicYearId = new URL(request.url).searchParams.get('academicYearId')
  return NextResponse.json({ classrooms: await listClassroomsForActor(auth.session, academicYearId) })
}

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) {
    return NextResponse.json({ error: 'Chỉ quản trị viên hoặc giáo viên được tạo lớp.' }, { status: auth.ok ? 403 : auth.status })
  }
  const parsed = createSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Thông tin lớp không hợp lệ.' }, { status: 400 })
  try {
    return NextResponse.json({ classroom: await createClassroomForActor(auth.session, parsed.data) }, { status: 201 })
  } catch (error) {
    if (error instanceof ManagementApplicationError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }
    throw error
  }
}
