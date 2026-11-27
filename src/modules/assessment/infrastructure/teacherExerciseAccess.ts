import { and, desc, eq, isNull, or } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import {
  classroomMemberships,
  classrooms,
  classroomStudents,
  teacherExercises,
} from '@/db/schema'

export type StudentTeacherExerciseAccess = {
  exercise: typeof teacherExercises.$inferSelect
  teacherId: string
  classroomId: string
  academicYearId: string | null
}

const exerciseColumns = {
  id: teacherExercises.id,
  teacherId: teacherExercises.teacherId,
  shapeKey: teacherExercises.shapeKey,
  gradeLevel: teacherExercises.gradeLevel,
  difficulty: teacherExercises.difficulty,
  practiceTopicCode: teacherExercises.practiceTopicCode,
  title: teacherExercises.title,
  questionType: teacherExercises.questionType,
  prompt: teacherExercises.prompt,
  options: teacherExercises.options,
  answer: teacherExercises.answer,
  topic: teacherExercises.topic,
  explanation: teacherExercises.explanation,
  hint: teacherExercises.hint,
  status: teacherExercises.status,
  updatedAt: teacherExercises.updatedAt,
  createdAt: teacherExercises.createdAt,
}

function activeClassTeacherCondition() {
  return or(
    eq(classrooms.currentTeacherId, teacherExercises.teacherId),
    and(
      isNull(classrooms.currentTeacherId),
      eq(classrooms.teacherId, teacherExercises.teacherId),
    ),
  )
}

function toAccess(row: typeof exerciseColumns extends infer _ ? {
  id: string
  teacherId: string
  shapeKey: string
  gradeLevel: number | null
  difficulty: string
  practiceTopicCode: string | null
  title: string
  questionType: string
  prompt: string
  options: string | null
  answer: string
  topic: string
  explanation: string | null
  hint: string | null
  status: string
  updatedAt: number
  createdAt: number
  classroomId: string
  academicYearId: string | null
} : never): StudentTeacherExerciseAccess {
  return {
    exercise: {
      id: row.id,
      teacherId: row.teacherId,
      shapeKey: row.shapeKey,
      gradeLevel: row.gradeLevel,
      difficulty: row.difficulty,
      practiceTopicCode: row.practiceTopicCode,
      title: row.title,
      questionType: row.questionType,
      prompt: row.prompt,
      options: row.options,
      answer: row.answer,
      topic: row.topic,
      explanation: row.explanation,
      hint: row.hint,
      status: row.status,
      updatedAt: row.updatedAt,
      createdAt: row.createdAt,
    },
    teacherId: row.teacherId,
    classroomId: row.classroomId,
    academicYearId: row.academicYearId,
  }
}

function uniqueAccesses(rows: StudentTeacherExerciseAccess[], limit: number) {
  const seen = new Set<string>()
  const result: StudentTeacherExerciseAccess[] = []
  for (const row of rows) {
    if (seen.has(row.exercise.id)) continue
    seen.add(row.exercise.id)
    result.push(row)
    if (result.length >= limit) break
  }
  return result
}

/**
 * Returns only exercises authored by the current teacher of an active class
 * in which the student has an active membership. The legacy membership join
 * is kept as a read-only compatibility path during the Management V2 rollout.
 */
export async function listStudentTeacherExerciseAccess(input: {
  studentId: string
  shapeKey: string
  exerciseId?: string
  limit?: number
}): Promise<StudentTeacherExerciseAccess[]> {
  if (!isDbConfigured()) return []
  const limit = Math.min(Math.max(input.limit ?? 50, 1), 50)
  const exerciseConditions = [
    eq(teacherExercises.shapeKey, input.shapeKey),
    eq(teacherExercises.status, 'published'),
    input.exerciseId ? eq(teacherExercises.id, input.exerciseId) : undefined,
  ].filter((condition): condition is NonNullable<typeof condition> => Boolean(condition))

  const modernRows = await db.select({
    ...exerciseColumns,
    classroomId: classrooms.id,
    academicYearId: classroomMemberships.academicYearId,
  }).from(teacherExercises)
    .innerJoin(classrooms, activeClassTeacherCondition())
    .innerJoin(classroomMemberships, and(
      eq(classroomMemberships.classroomId, classrooms.id),
      eq(classroomMemberships.studentId, input.studentId),
      eq(classroomMemberships.status, 'active'),
    ))
    .where(and(eq(classrooms.status, 'active'), ...exerciseConditions))
    .orderBy(desc(classroomMemberships.isPrimary), desc(teacherExercises.createdAt))
    .limit(limit * 3)

  const legacyRows = await db.select({
    ...exerciseColumns,
    classroomId: classrooms.id,
    academicYearId: classrooms.academicYearId,
  }).from(teacherExercises)
    .innerJoin(classrooms, activeClassTeacherCondition())
    .innerJoin(classroomStudents, and(
      eq(classroomStudents.classroomId, classrooms.id),
      eq(classroomStudents.studentId, input.studentId),
    ))
    .where(and(eq(classrooms.status, 'active'), ...exerciseConditions))
    .orderBy(desc(teacherExercises.createdAt))
    .limit(limit * 3)

  return uniqueAccesses(
    [...modernRows.map(toAccess), ...legacyRows.map(toAccess)]
      .sort((left, right) => right.exercise.createdAt - left.exercise.createdAt),
    limit,
  )
}

export async function getStudentTeacherExerciseAccess(input: {
  studentId: string
  exerciseId: string
  shapeKey: string
}): Promise<StudentTeacherExerciseAccess | null> {
  const [access] = await listStudentTeacherExerciseAccess({ ...input, limit: 1 })
  return access ?? null
}
