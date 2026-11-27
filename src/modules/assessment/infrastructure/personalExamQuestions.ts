import { and, eq, inArray } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { teacherExercises } from '@/db/schema'
import type { AssessmentQuestion, GradedTopic, PracticeTopicCode, QuestionDifficulty } from '../domain/question'

export async function listPersonalExamQuestions(teacherId: string, shapeKeys: string[]) {
  if (!isDbConfigured() || shapeKeys.length === 0) return []
  return db.select().from(teacherExercises).where(and(
    eq(teacherExercises.teacherId, teacherId),
    eq(teacherExercises.status, 'published'),
    inArray(teacherExercises.shapeKey, shapeKeys),
  )).limit(200)
}

export function personalExamQuestion(row: typeof teacherExercises.$inferSelect): AssessmentQuestion | null {
  if (row.questionType !== 'choice' && row.questionType !== 'choice_blank') return null
  let options: unknown
  try { options = row.options ? JSON.parse(row.options) : null } catch { return null }
  if (!Array.isArray(options) || options.length !== 4 || !options.every((option) => typeof option === 'string') || !options.includes(row.answer)) return null
  return {
    id: `teacher-${row.id}`, shapeKey: row.shapeKey,
    type: row.questionType,
    topic: (row.topic === 'self' ? 'custom' : row.topic) as GradedTopic,
    prompt: row.prompt, options, answer: row.answer,
    explanation: row.explanation, hint: row.hint,
    difficulty: row.difficulty as QuestionDifficulty,
    practiceTopicCode: row.practiceTopicCode as PracticeTopicCode | undefined,
  }
}
