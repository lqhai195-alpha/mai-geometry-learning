import { and, eq } from 'drizzle-orm'
import { db } from '@/db/client'
import { exerciseBank, teacherExercises } from '@/db/schema'
import { getShapeRecord } from '@/lib/geo-ai/data/serverShapes'
import { buildLessonAssessment } from '../domain/lessonQuestions'
import type { AssessmentQuestion, ExerciseSource, GradedTopic } from '../domain/question'

function parseOptions(value: string | null): AssessmentQuestion['options'] {
  if (!value) return undefined
  try {
    const parsed = JSON.parse(value) as unknown
    return Array.isArray(parsed) ? parsed as AssessmentQuestion['options'] : undefined
  } catch {
    return undefined
  }
}

export async function getAssessmentQuestions(input: {
  source: ExerciseSource
  shapeKey: string
  exerciseIds: string[]
  blueprint: 'standard' | 'formula-discovery'
}): Promise<AssessmentQuestion[]> {
  if (input.source === 'lesson_practice') {
    const record = await getShapeRecord(input.shapeKey)
    if (!record?.lessonContent) return []
    const builtIn = buildLessonAssessment(
      record.fallbackSpec.shape as Parameters<typeof buildLessonAssessment>[0],
      record.lessonContent,
      input.blueprint,
    )
    if (!db || input.exerciseIds.length === 0) return builtIn

    const allowed = new Set(input.exerciseIds)
    const rows = await db
      .select()
      .from(teacherExercises)
      .where(eq(teacherExercises.shapeKey, input.shapeKey))
    const authored = rows.filter((row) => allowed.has(row.id)).map((row): AssessmentQuestion => ({
      id: `teacher-${row.id}`,
      type: row.questionType as AssessmentQuestion['type'],
      topic: (row.topic === 'self' ? 'custom' : row.topic) as GradedTopic,
      options: parseOptions(row.options),
      answer: row.answer,
    }))
    return [...builtIn, ...authored]
  }

  if (!db || input.exerciseIds.length === 0) return []

  if (input.source === 'teacher_exercise') {
    const rows = await db
      .select()
      .from(teacherExercises)
      .where(eq(teacherExercises.shapeKey, input.shapeKey))
    const allowed = new Set(input.exerciseIds)
    return rows.filter((row) => allowed.has(row.id)).map((row) => ({
      id: `teacher-${row.id}`,
      type: row.questionType as AssessmentQuestion['type'],
      topic: (row.topic === 'self' ? 'custom' : row.topic) as GradedTopic,
      options: parseOptions(row.options),
      answer: row.answer,
    }))
  }

  const rows = await db
    .select()
    .from(exerciseBank)
    .where(and(eq(exerciseBank.shapeKey, input.shapeKey)))
  const allowed = new Set(input.exerciseIds.map((id) => id.replace(/^remediation-/, '')))
  return rows.filter((row) => allowed.has(row.id)).map((row) => ({
    id: `remediation-${row.id}`,
    type: row.questionType as AssessmentQuestion['type'],
    topic: row.topic as GradedTopic,
    options: parseOptions(row.options),
    answer: row.answer,
    explanation: row.explanation,
  }))
}
