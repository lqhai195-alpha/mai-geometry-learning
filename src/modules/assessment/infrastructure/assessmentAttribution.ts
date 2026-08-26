import { and, eq } from 'drizzle-orm'
import { db } from '@/db/client'
import {
  assignments,
  classroomMemberships,
  classrooms,
  studentProfiles,
} from '@/db/schema'

export type AssessmentAttribution = {
  teacherId: string | null
  classroomId: string | null
  academicYearId: string | null
  source: 'assignment' | 'teacher_exercise' | 'current_membership' | 'unassigned'
}

export async function resolveAssessmentAttribution(input: {
  studentId: string
  assignmentId?: string | null
}): Promise<AssessmentAttribution> {
  if (input.assignmentId) {
    const [assignment] = await db.select({
      teacherId: classrooms.currentTeacherId,
      legacyTeacherId: classrooms.teacherId,
      classroomId: classrooms.id,
      academicYearId: classrooms.academicYearId,
    }).from(assignments)
      .innerJoin(classrooms, eq(assignments.classroomId, classrooms.id))
      .where(eq(assignments.id, input.assignmentId))
      .limit(1)
    if (assignment) {
      return {
        teacherId: assignment.teacherId ?? assignment.legacyTeacherId,
        classroomId: assignment.classroomId,
        academicYearId: assignment.academicYearId,
        source: 'assignment',
      }
    }
  }

  const [membership] = await db.select({
    teacherId: classrooms.currentTeacherId,
    legacyTeacherId: classrooms.teacherId,
    classroomId: classrooms.id,
    academicYearId: classroomMemberships.academicYearId,
  }).from(classroomMemberships)
    .innerJoin(classrooms, eq(classroomMemberships.classroomId, classrooms.id))
    .where(and(
      eq(classroomMemberships.studentId, input.studentId),
      eq(classroomMemberships.status, 'active'),
      eq(classroomMemberships.isPrimary, 1),
    ))
    .limit(1)
  if (membership) {
    return {
      teacherId: membership.teacherId ?? membership.legacyTeacherId,
      classroomId: membership.classroomId,
      academicYearId: membership.academicYearId,
      source: 'current_membership',
    }
  }

  const [profile] = await db.select({ teacherId: studentProfiles.teacherId })
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, input.studentId))
    .limit(1)
  return {
    teacherId: profile?.teacherId ?? null,
    classroomId: null,
    academicYearId: null,
    source: 'unassigned',
  }
}
