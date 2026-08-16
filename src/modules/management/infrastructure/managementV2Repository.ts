import { and, desc, eq, inArray } from 'drizzle-orm'
import { db, type GeoAIDb } from '@/db/client'
import {
  academicYears,
  classroomMemberships,
  classrooms,
  classroomStudents,
  classroomTeacherAssignments,
  learningUsers,
  studentProfiles,
} from '@/db/schema'
import type { MembershipEndReason, MembershipSource } from '../domain/types'
import { ManagementApplicationError } from '../application/errors'

export type ManagementExecutor = Pick<GeoAIDb, 'select' | 'insert' | 'update' | 'delete'>

export function normalizeClassroomName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd')
    .replaceAll('Đ', 'D')
    .toLocaleLowerCase('vi-VN')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

export async function findRegistrationYear(executor: ManagementExecutor = db) {
  const [year] = await executor.select().from(academicYears)
    .where(and(
      eq(academicYears.registrationOpen, 1),
      inArray(academicYears.status, ['planning', 'active']),
    ))
    .orderBy(desc(academicYears.startAt))
    .limit(1)
  return year ?? null
}

export async function findCurrentAcademicYear(executor: ManagementExecutor = db) {
  const registrationYear = await findRegistrationYear(executor)
  if (registrationYear) return registrationYear
  const [year] = await executor.select().from(academicYears)
    .where(eq(academicYears.status, 'active'))
    .orderBy(desc(academicYears.startAt))
    .limit(1)
  return year ?? null
}

export async function createClassroomV2(executor: ManagementExecutor, input: {
  id: string
  actorId: string
  ownerTeacherId: string
  academicYearId: string
  name: string
  gradeLevel: 7 | 8 | 9
  status: 'planning' | 'active'
  enrollmentOpen: boolean
  legacyJoinCode: string
  now: number
}) {
  const [year] = await executor.select({ id: academicYears.id, status: academicYears.status })
    .from(academicYears)
    .where(eq(academicYears.id, input.academicYearId))
    .limit(1)
  if (!year || !['planning', 'active'].includes(year.status)) {
    throw new ManagementApplicationError('CLASSROOM_YEAR_INVALID', 409, 'Năm học không cho phép tạo lớp mới.')
  }

  await executor.insert(classrooms).values({
    id: input.id,
    teacherId: input.ownerTeacherId,
    currentTeacherId: input.ownerTeacherId,
    academicYearId: input.academicYearId,
    name: input.name,
    normalizedName: normalizeClassroomName(input.name),
    gradeLevel: input.gradeLevel,
    joinCode: input.legacyJoinCode,
    legacyJoinCode: input.legacyJoinCode,
    status: input.status,
    enrollmentOpen: input.enrollmentOpen && input.status === 'active' ? 1 : 0,
    createdBy: input.actorId,
    createdAt: input.now,
    updatedAt: input.now,
  })
  await executor.insert(classroomTeacherAssignments).values({
    id: crypto.randomUUID(),
    classroomId: input.id,
    teacherId: input.ownerTeacherId,
    startedAt: input.now,
    changeReason: 'classroom_created',
    changedBy: input.actorId,
  })
}

export async function assignStudentToClassroomDual(executor: ManagementExecutor, input: {
  classroomId: string
  studentId: string
  actorId: string | null
  source: MembershipSource
  now: number
}) {
  const [classroom] = await executor.select({
    id: classrooms.id,
    academicYearId: classrooms.academicYearId,
    teacherId: classrooms.currentTeacherId,
    status: classrooms.status,
  }).from(classrooms).where(eq(classrooms.id, input.classroomId)).limit(1)
  if (!classroom || classroom.status !== 'active' || !classroom.academicYearId || !classroom.teacherId) {
    throw new ManagementApplicationError('CLASSROOM_UNAVAILABLE', 409, 'Lớp không còn sẵn sàng để xếp học sinh.')
  }

  const [student] = await executor.select({
    id: learningUsers.id,
    status: learningUsers.status,
    teacherId: studentProfiles.teacherId,
  }).from(learningUsers)
    .innerJoin(studentProfiles, eq(studentProfiles.userId, learningUsers.id))
    .where(and(eq(learningUsers.id, input.studentId), eq(learningUsers.role, 'student')))
    .limit(1)
  if (!student || student.status !== 'active') {
    throw new ManagementApplicationError('RESOURCE_CONFLICT', 409, 'Học sinh không ở trạng thái hoạt động.')
  }
  if (student.teacherId !== classroom.teacherId) {
    throw new ManagementApplicationError('STUDENT_TEACHER_MISMATCH', 409, 'Học sinh không thuộc giáo viên sở hữu lớp.')
  }

  const [currentMembership] = await executor.select({
    id: classroomMemberships.id,
    classroomId: classroomMemberships.classroomId,
  }).from(classroomMemberships)
    .where(and(
      eq(classroomMemberships.studentId, input.studentId),
      eq(classroomMemberships.academicYearId, classroom.academicYearId),
      eq(classroomMemberships.status, 'active'),
      eq(classroomMemberships.isPrimary, 1),
    ))
    .limit(1)

  if (currentMembership && currentMembership.classroomId !== input.classroomId) {
    throw new ManagementApplicationError('PRIMARY_MEMBERSHIP_CONFLICT', 409, 'Học sinh đã thuộc một lớp khác trong năm học này.')
  }

  const [legacyMembership] = await executor.select({ id: classroomStudents.id })
    .from(classroomStudents)
    .where(and(
      eq(classroomStudents.classroomId, input.classroomId),
      eq(classroomStudents.studentId, input.studentId),
    ))
    .limit(1)
  if (!legacyMembership) {
    await executor.insert(classroomStudents).values({
      id: crypto.randomUUID(),
      classroomId: input.classroomId,
      studentId: input.studentId,
      createdAt: input.now,
    })
  }
  if (!currentMembership) {
    await executor.insert(classroomMemberships).values({
      id: crypto.randomUUID(),
      classroomId: input.classroomId,
      studentId: input.studentId,
      academicYearId: classroom.academicYearId,
      isPrimary: 1,
      status: 'active',
      joinedAt: input.now,
      membershipSource: input.source,
      addedBy: input.actorId,
      createdAt: input.now,
      updatedAt: input.now,
    })
  }

  return { alreadyMember: Boolean(currentMembership && legacyMembership), academicYearId: classroom.academicYearId }
}

export async function endActiveStudentMembershipsDual(executor: ManagementExecutor, input: {
  studentId: string
  reason: MembershipEndReason
  endedAt: number
}) {
  const activeMemberships = await executor.select({
    id: classroomMemberships.id,
    classroomId: classroomMemberships.classroomId,
  }).from(classroomMemberships)
    .where(and(
      eq(classroomMemberships.studentId, input.studentId),
      eq(classroomMemberships.status, 'active'),
    ))
  if (activeMemberships.length > 0) {
    await executor.update(classroomMemberships).set({
      status: 'ended',
      endedAt: input.endedAt,
      endReason: input.reason,
      updatedAt: input.endedAt,
    }).where(inArray(classroomMemberships.id, activeMemberships.map((membership) => membership.id)))
  }
  await executor.delete(classroomStudents).where(eq(classroomStudents.studentId, input.studentId))
  return activeMemberships
}

export async function endClassroomMembershipsDual(executor: ManagementExecutor, input: {
  classroomId: string
  reason: MembershipEndReason
  endedAt: number
}) {
  const activeMemberships = await executor.select({ id: classroomMemberships.id })
    .from(classroomMemberships)
    .where(and(
      eq(classroomMemberships.classroomId, input.classroomId),
      eq(classroomMemberships.status, 'active'),
    ))
  if (activeMemberships.length > 0) {
    await executor.update(classroomMemberships).set({
      status: 'ended',
      endedAt: input.endedAt,
      endReason: input.reason,
      updatedAt: input.endedAt,
    }).where(inArray(classroomMemberships.id, activeMemberships.map((membership) => membership.id)))
  }
  await executor.delete(classroomStudents).where(eq(classroomStudents.classroomId, input.classroomId))
  return activeMemberships.length
}

export async function moveStudentToClassroomDual(executor: ManagementExecutor, input: {
  classroomId: string
  studentId: string
  actorId: string
  now: number
}) {
  await endActiveStudentMembershipsDual(executor, {
    studentId: input.studentId,
    reason: 'moved_class',
    endedAt: input.now,
  })
  return assignStudentToClassroomDual(executor, {
    classroomId: input.classroomId,
    studentId: input.studentId,
    actorId: input.actorId,
    source: 'transfer',
    now: input.now,
  })
}
