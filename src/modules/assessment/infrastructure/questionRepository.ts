import { and, desc, eq, notInArray, sql } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { exerciseBank, teacherExercises } from '@/db/schema'
import { getShapeRecord } from '@/lib/geo-ai/data/serverShapes'
import { buildLessonAssessment } from '../domain/lessonQuestions'
import type { AssessmentQuestion, ExerciseSource, GradedTopic } from '../domain/question'
import { selectCuratedLessonAssessment } from '../domain/lessonAssessmentRegistry'

function parseOptions(value: string | null): AssessmentQuestion['options'] {
  if (!value) return undefined
  try {
    const parsed = JSON.parse(value) as unknown
    return Array.isArray(parsed) ? parsed as AssessmentQuestion['options'] : undefined
  } catch {
    return undefined
  }
}

export async function selectQuestionsForSession(input: {
  source: ExerciseSource
  shapeKey: string
  blueprint: 'standard' | 'self-practice-standard-10-v1' | 'formula-discovery'
  remediationTopic?: GradedTopic
  excludeQuestionIds?: string[]
}): Promise<AssessmentQuestion[]> {
  if (input.source === 'lesson_practice' || input.source === 'self_practice') {
    if (input.blueprint === 'standard' || input.blueprint === 'self-practice-standard-10-v1') {
      const curated = selectCuratedLessonAssessment(input.shapeKey)
      if (curated) return curated
    }
    const record = await getShapeRecord(input.shapeKey)
    if (!record?.lessonContent) return []
    const builtIn = buildLessonAssessment(
      record.fallbackSpec.shape as Parameters<typeof buildLessonAssessment>[0],
      record.lessonContent,
      input.blueprint === 'self-practice-standard-10-v1' ? 'standard' : input.blueprint,
    )
    if (!isDbConfigured()) return builtIn

    return builtIn
  }

  if (!isDbConfigured()) return []
  if (input.source === 'teacher_exercise') {
    const rows = await db
      .select()
      .from(teacherExercises)
      .where(eq(teacherExercises.shapeKey, input.shapeKey))
      .orderBy(desc(teacherExercises.createdAt))
      .limit(10)
    return rows.map((row): AssessmentQuestion => ({
      id: `teacher-${row.id}`,
      type: row.questionType as AssessmentQuestion['type'],
      topic: (row.topic === 'self' ? 'custom' : row.topic) as GradedTopic,
      prompt: row.prompt,
      options: parseOptions(row.options),
      answer: row.answer,
      hint: 'Xem lại bài học rồi thử lại.',
    }))
  }

  if (!input.remediationTopic) return []
  const excludedIds = (input.excludeQuestionIds ?? [])
    .map((id) => id.replace(/^remediation-/, ''))
    .filter(Boolean)
  const base = and(
    eq(exerciseBank.shapeKey, input.shapeKey),
    eq(exerciseBank.topic, input.remediationTopic),
  )
  const rows = await db
    .select()
    .from(exerciseBank)
    .where(excludedIds.length > 0 ? and(base, notInArray(exerciseBank.id, excludedIds)) : base)
    .orderBy(sql`RANDOM()`)
    .limit(5)
  return rows.map((row): AssessmentQuestion => ({
    id: `remediation-${row.id}`,
    type: row.questionType as AssessmentQuestion['type'],
    topic: row.topic as GradedTopic,
    prompt: row.prompt,
    options: parseOptions(row.options),
    answer: row.answer,
    hint: 'Ôn tập lại phần kiến thức này.',
    explanation: row.explanation,
  }))
}
