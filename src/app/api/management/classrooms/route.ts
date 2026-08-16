import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db, isDbConfigured } from '@/db/client'
import { academicYears, adminAuditEvents, classroomMemberships, classrooms, learningUsers, teacherProfiles } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { generateClassJoinCode } from '@/lib/studentAccount'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'
import { ManagementApplicationError } from '@/modules/management/application/errors'
import { createClassroomV2 } from '@/modules/management/infrastructure/managementV2Repository'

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
  const url = new URL(request.url)
  const academicYearId = url.searchParams.get('academicYearId')
  const conditions = [auth.session.role === 'teacher' ? eq(classrooms.currentTeacherId, auth.session.id) : undefined]
  if (academicYearId) conditions.push(eq(classrooms.academicYearId, academicYearId))
  const rows = await db.select({
    id: classrooms.id,
    name: classrooms.name,
    normalizedName: classrooms.normalizedName,
    gradeLevel: classrooms.gradeLevel,
    status: classrooms.status,
    enrollmentOpen: classrooms.enrollmentOpen,
    academicYearId: classrooms.academicYearId,
    academicYearLabel: academicYears.label,
    teacherId: classrooms.currentTeacherId,
    teacherName: learningUsers.name,
    teacherTitle: teacherProfiles.teacherTitle,
    createdAt: classrooms.createdAt,
    activeStudentCount: sql<number>`count(distinct case when ${classroomMemberships.status} = 'active' then ${classroomMemberships.studentId} end)`,
  }).from(classrooms)
    .leftJoin(academicYears, eq(academicYears.id, classrooms.academicYearId))
    .leftJoin(learningUsers, eq(learningUsers.id, classrooms.currentTeacherId))
    .leftJoin(teacherProfiles, eq(teacherProfiles.userId, classrooms.currentTeacherId))
    .leftJoin(classroomMemberships, eq(classroomMemberships.classroomId, classrooms.id))
    .where(and(...conditions.filter(Boolean) as ReturnType<typeof eq>[]))
    .groupBy(classrooms.id)
    .orderBy(desc(classrooms.createdAt))
  return NextResponse.json({
    classrooms: rows.map((row) => ({
      ...row,
      enrollmentOpen: Boolean(row.enrollmentOpen),
      teacherName: row.teacherName
        ? formatTeacherName(row.teacherName, isTeacherTitle(row.teacherTitle) ? row.teacherTitle : null)
        : null,
    })),
  })
}

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) {
    return NextResponse.json({ error: 'Chỉ quản trị viên hoặc giáo viên được tạo lớp.' }, { status: auth.ok ? 403 : auth.status })
  }
  const parsed = createSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Thông tin lớp không hợp lệ.' }, { status: 400 })
  const ownerTeacherId = auth.session.role === 'admin' ? parsed.data.teacherId : auth.session.id
  if (!ownerTeacherId) return NextResponse.json({ error: 'Quản trị viên cần chọn giáo viên sở hữu lớp.' }, { status: 422 })
  const [teacher] = await db.select({ id: learningUsers.id }).from(learningUsers)
    .innerJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
    .where(and(
      eq(learningUsers.id, ownerTeacherId),
      eq(learningUsers.role, 'teacher'),
      eq(learningUsers.status, 'active'),
      eq(teacherProfiles.codeStatus, 'active'),
    )).limit(1)
  if (!teacher) return NextResponse.json({ error: 'Giáo viên sở hữu không hợp lệ.' }, { status: 409 })

  let legacyJoinCode = ''
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = generateClassJoinCode()
    const [existing] = await db.select({ id: classrooms.id }).from(classrooms)
      .where(eq(classrooms.joinCode, candidate)).limit(1)
    if (!existing) { legacyJoinCode = candidate; break }
  }
  if (!legacyJoinCode) return NextResponse.json({ error: 'Chưa tạo được mã lớp nội bộ.' }, { status: 503 })

  const id = crypto.randomUUID()
  const now = Math.floor(Date.now() / 1000)
  try {
    await db.transaction(async (tx) => {
      await createClassroomV2(tx, {
        id,
        actorId: auth.session.id,
        ownerTeacherId,
        academicYearId: parsed.data.academicYearId,
        name: parsed.data.name,
        gradeLevel: parsed.data.gradeLevel,
        status: parsed.data.status,
        enrollmentOpen: parsed.data.enrollmentOpen,
        legacyJoinCode,
        now,
      })
      await tx.insert(adminAuditEvents).values({
        id: crypto.randomUUID(),
        actorId: auth.session.id,
        resourceType: 'classroom',
        resourceId: id,
        action: 'classroom_created',
        metadata: JSON.stringify({ ownerTeacherId, academicYearId: parsed.data.academicYearId, gradeLevel: parsed.data.gradeLevel }),
      })
    })
  } catch (error) {
    const message = error instanceof ManagementApplicationError ? error.message : 'Tên lớp đã tồn tại trong năm học này.'
    return NextResponse.json({ error: message }, { status: error instanceof ManagementApplicationError ? error.status : 409 })
  }
  return NextResponse.json({
    classroom: { id, name: parsed.data.name, academicYearId: parsed.data.academicYearId, gradeLevel: parsed.data.gradeLevel, ownerTeacherId, status: parsed.data.status, enrollmentOpen: parsed.data.enrollmentOpen },
  }, { status: 201 })
}
