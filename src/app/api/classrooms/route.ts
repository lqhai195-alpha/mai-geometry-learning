import { NextResponse } from 'next/server'
import { desc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { isManagementV2ReadEnabled, isManagementV2WriteEnabled } from '@/core/config/managementV2'
import { db, isDbConfigured } from '@/db/client'
import { classrooms, learningUsers, teacherProfiles } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { generateClassJoinCode } from '@/lib/studentAccount'
import { createClassroomV2, findCurrentAcademicYear } from '@/modules/management/infrastructure/managementV2Repository'

export const runtime = 'nodejs'

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  gradeLevel: z.union([z.literal(7), z.literal(8), z.literal(9)]).optional(),
  academicYearId: z.string().min(1).optional(),
  teacherId: z.string().uuid().optional(),
  enrollmentOpen: z.boolean().optional(),
})

export async function GET() {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || (auth.session.role !== 'teacher' && auth.session.role !== 'admin')) {
    return NextResponse.json({ error: 'Chỉ admin hoặc giáo viên được quản lý lớp.' }, { status: auth.status })
  }
  const teacherColumn = isManagementV2ReadEnabled() ? classrooms.currentTeacherId : classrooms.teacherId
  const rows = await db.select().from(classrooms)
    .where(eq(teacherColumn, auth.session.id)).orderBy(desc(classrooms.createdAt))
  return NextResponse.json({ classrooms: rows })
}

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || (auth.session.role !== 'teacher' && auth.session.role !== 'admin')) {
    return NextResponse.json({ error: 'Chỉ admin hoặc giáo viên được tạo lớp.' }, { status: auth.status })
  }
  const parsed = createSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Tên lớp không hợp lệ.' }, { status: 400 })

  let joinCode = ''
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = generateClassJoinCode()
    const [existing] = await db.select({ id: classrooms.id }).from(classrooms)
      .where(eq(classrooms.joinCode, candidate)).limit(1)
    if (!existing) {
      joinCode = candidate
      break
    }
  }
  if (!joinCode) return NextResponse.json({ error: 'Chưa tạo được mã lớp an toàn.' }, { status: 503 })

  const classroom = {
    id: crypto.randomUUID(),
    teacherId: auth.session.id,
    name: parsed.data.name,
    joinCode,
    status: 'active',
  }
  if (isManagementV2WriteEnabled()) {
    const ownerTeacherId = auth.session.role === 'admin' ? parsed.data.teacherId : auth.session.id
    if (!ownerTeacherId) return NextResponse.json({ error: 'Quản trị viên cần chọn giáo viên sở hữu lớp.' }, { status: 422 })
    if (!parsed.data.gradeLevel) return NextResponse.json({ error: 'Cần chọn khối 7, 8 hoặc 9.' }, { status: 422 })
    const [teacher] = await db.select({ id: learningUsers.id }).from(learningUsers)
      .innerJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
      .where(eq(learningUsers.id, ownerTeacherId)).limit(1)
    if (!teacher) return NextResponse.json({ error: 'Giáo viên sở hữu không hợp lệ.' }, { status: 409 })
    const year = parsed.data.academicYearId
      ? { id: parsed.data.academicYearId }
      : await findCurrentAcademicYear()
    if (!year) return NextResponse.json({ error: 'Chưa cấu hình năm học.' }, { status: 503 })
    const now = Math.floor(Date.now() / 1000)
    await db.transaction(async (tx) => {
      await createClassroomV2(tx, {
        id: classroom.id,
        actorId: auth.session.id,
        ownerTeacherId,
        academicYearId: year.id,
        name: classroom.name,
        gradeLevel: parsed.data.gradeLevel!,
        status: 'active',
        enrollmentOpen: parsed.data.enrollmentOpen ?? true,
        legacyJoinCode: joinCode,
        now,
      })
    })
    classroom.teacherId = ownerTeacherId
  } else {
    await db.insert(classrooms).values(classroom)
  }
  return NextResponse.json({ classroom }, { status: 201 })
}
