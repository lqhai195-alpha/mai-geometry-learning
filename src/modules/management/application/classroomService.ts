import { and, desc, eq, isNull, ne, or, sql } from 'drizzle-orm'
import { db } from '@/db/client'
import { academicYears, adminAuditEvents, classroomMemberships, classrooms, learningUsers, teacherProfiles } from '@/db/schema'
import { generateClassJoinCode } from '@/lib/studentAccount'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'
import type { LearningSession } from '@/modules/identity/domain/session'
import { ManagementApplicationError } from './errors'
import { createClassroomV2, normalizeClassroomName } from '../infrastructure/managementV2Repository'

function isClassroomNameConflict(error: unknown): boolean {
  let current = error
  while (current instanceof Error) {
    if (/classrooms_teacher_year_name_unique|UNIQUE constraint failed: classrooms\.current_teacher_id, classrooms\.academic_year_id, classrooms\.normalized_name/.test(current.message)) return true
    current = current.cause
  }
  return false
}

export async function listClassroomsForActor(actor: LearningSession, academicYearId: string | null) {
  const conditions = [actor.role === 'teacher' ? eq(classrooms.currentTeacherId, actor.id) : undefined]
  conditions.push(or(isNull(classrooms.previousStatus), ne(classrooms.previousStatus, 'discarded'))!)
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
  return rows.map((row) => ({
    ...row,
    enrollmentOpen: Boolean(row.enrollmentOpen),
    teacherName: row.teacherName
      ? formatTeacherName(row.teacherName, isTeacherTitle(row.teacherTitle) ? row.teacherTitle : null)
      : null,
  }))
}

export type CreateClassroomInput = {
  name: string
  academicYearId: string
  gradeLevel: 7 | 8 | 9
  teacherId?: string
  status: 'planning' | 'active'
  enrollmentOpen: boolean
}

export async function createClassroomForActor(actor: LearningSession, data: CreateClassroomInput) {
  const ownerTeacherId = actor.role === 'admin' ? data.teacherId : actor.id
  if (!ownerTeacherId) throw new ManagementApplicationError('CLASSROOM_OWNER_REQUIRED', 422, 'Quản trị viên cần chọn giáo viên sở hữu lớp.')
  const [teacher] = await db.select({ id: learningUsers.id }).from(learningUsers)
    .innerJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
    .where(and(
      eq(learningUsers.id, ownerTeacherId),
      eq(learningUsers.role, 'teacher'),
      eq(learningUsers.status, 'active'),
      eq(teacherProfiles.codeStatus, 'active'),
    )).limit(1)
  if (!teacher) throw new ManagementApplicationError('CLASSROOM_OWNER_INVALID', 409, 'Giáo viên sở hữu không hợp lệ.')

  const [sameName] = await db.select({ status: classrooms.status }).from(classrooms)
    .where(and(
      eq(classrooms.currentTeacherId, ownerTeacherId),
      eq(classrooms.academicYearId, data.academicYearId),
      eq(classrooms.normalizedName, normalizeClassroomName(data.name)),
      ne(classrooms.status, 'archived'),
    )).limit(1)
  if (sameName) {
    throw new ManagementApplicationError('CLASSROOM_NAME_EXISTS', 409,
      sameName.status === 'closed'
        ? 'Lớp cùng tên đã kết thúc trong năm học này. Hãy dùng tên khác hoặc nhờ quản trị viên kiểm tra lớp cũ.'
        : 'Tên lớp đã tồn tại trong năm học này.')
  }

  let legacyJoinCode = ''
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = generateClassJoinCode()
    const [existing] = await db.select({ id: classrooms.id }).from(classrooms)
      .where(eq(classrooms.joinCode, candidate)).limit(1)
    if (!existing) { legacyJoinCode = candidate; break }
  }
  if (!legacyJoinCode) throw new ManagementApplicationError('CLASSROOM_CODE_UNAVAILABLE', 503, 'Chưa tạo được mã lớp nội bộ.')

  const id = crypto.randomUUID()
  const now = Math.floor(Date.now() / 1000)
  try {
    await db.transaction(async (tx) => {
      await createClassroomV2(tx, {
        id,
        actorId: actor.id,
        ownerTeacherId,
        academicYearId: data.academicYearId,
        name: data.name,
        gradeLevel: data.gradeLevel,
        status: data.status,
        enrollmentOpen: data.enrollmentOpen,
        legacyJoinCode,
        now,
      })
      await tx.insert(adminAuditEvents).values({
        id: crypto.randomUUID(),
        actorId: actor.id,
        resourceType: 'classroom',
        resourceId: id,
        action: 'classroom_created',
        metadata: JSON.stringify({ ownerTeacherId, academicYearId: data.academicYearId, gradeLevel: data.gradeLevel }),
      })
    })
  } catch (error) {
    if (error instanceof ManagementApplicationError) throw error
    if (isClassroomNameConflict(error)) {
      throw new ManagementApplicationError('CLASSROOM_NAME_EXISTS', 409, 'Tên lớp đã tồn tại trong năm học này.')
    }
    throw error
  }
  return {
    id,
    name: data.name,
    academicYearId: data.academicYearId,
    gradeLevel: data.gradeLevel,
    ownerTeacherId,
    status: data.status,
    enrollmentOpen: data.enrollmentOpen,
  }
}
