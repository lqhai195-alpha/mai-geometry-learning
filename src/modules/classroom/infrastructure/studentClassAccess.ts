import { and, eq } from 'drizzle-orm'
import { db } from '@/db/client'
import { classroomMemberships, classrooms } from '@/db/schema'
import { findCurrentAcademicYear } from '@/modules/management/infrastructure/managementV2Repository'

export async function currentStudentClassroomId(studentId: string): Promise<string | null> {
  const currentYear = await findCurrentAcademicYear()
  if (!currentYear) return null
  const [membership] = await db.select({ classroomId: classroomMemberships.classroomId })
    .from(classroomMemberships)
    .innerJoin(classrooms, eq(classroomMemberships.classroomId, classrooms.id))
    .where(and(
      eq(classroomMemberships.studentId, studentId),
      eq(classroomMemberships.status, 'active'),
      eq(classroomMemberships.isPrimary, 1),
      eq(classrooms.status, 'active'),
      eq(classroomMemberships.academicYearId, currentYear.id),
    ))
    .limit(1)
  return membership?.classroomId ?? null
}

export async function currentClassmateIds(classroomId: string): Promise<string[]> {
  const currentYear = await findCurrentAcademicYear()
  if (!currentYear) return []
  const memberships = await db.select({ studentId: classroomMemberships.studentId })
    .from(classroomMemberships)
    .innerJoin(classrooms, eq(classroomMemberships.classroomId, classrooms.id))
    .where(and(
      eq(classroomMemberships.classroomId, classroomId),
      eq(classroomMemberships.status, 'active'),
      eq(classroomMemberships.isPrimary, 1),
      eq(classrooms.status, 'active'),
      eq(classroomMemberships.academicYearId, currentYear.id),
    ))
  return memberships.map((membership) => membership.studentId)
}
