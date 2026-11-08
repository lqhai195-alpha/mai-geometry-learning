import { and, eq } from 'drizzle-orm'
import { isManagementV2ReadEnabled } from '@/core/config/managementV2'
import { db, isDbConfigured } from '@/db/client'
import { assignments, classroomMemberships, classroomStudents } from '@/db/schema'

export async function studentCanAccessAssignment(input: {
  studentId: string
  assignmentId: string
  lessonKey: string
}): Promise<boolean> {
  if (!isDbConfigured()) return false
  const [assigned] = await db
    .select({ shapeKey: assignments.shapeKey })
    .from(assignments)
    .innerJoin(classroomMemberships, eq(assignments.classroomId, classroomMemberships.classroomId))
    .where(and(
      eq(assignments.id, input.assignmentId),
      eq(classroomMemberships.studentId, input.studentId),
      eq(classroomMemberships.status, 'active'),
      eq(classroomMemberships.isPrimary, 1),
      eq(assignments.status, 'published'),
    ))
    .limit(1)
  if (assigned?.shapeKey === input.lessonKey) return true
  if (isManagementV2ReadEnabled()) return false
  const [legacyAssigned] = await db.select({ shapeKey: assignments.shapeKey }).from(assignments)
    .innerJoin(classroomStudents, eq(assignments.classroomId, classroomStudents.classroomId))
    .where(and(eq(assignments.id, input.assignmentId), eq(classroomStudents.studentId, input.studentId), eq(assignments.status, 'published')))
    .limit(1)
  return legacyAssigned?.shapeKey === input.lessonKey
}
