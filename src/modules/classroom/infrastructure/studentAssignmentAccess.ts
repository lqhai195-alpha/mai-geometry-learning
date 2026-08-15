import { and, eq } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { assignments, classroomStudents } from '@/db/schema'

export async function studentCanAccessAssignment(input: {
  studentId: string
  assignmentId: string
  lessonKey: string
}): Promise<boolean> {
  if (!isDbConfigured()) return false
  const [assigned] = await db
    .select({ shapeKey: assignments.shapeKey })
    .from(assignments)
    .innerJoin(classroomStudents, eq(assignments.classroomId, classroomStudents.classroomId))
    .where(and(
      eq(assignments.id, input.assignmentId),
      eq(classroomStudents.studentId, input.studentId),
      eq(assignments.status, 'published'),
    ))
    .limit(1)
  return assigned?.shapeKey === input.lessonKey
}
