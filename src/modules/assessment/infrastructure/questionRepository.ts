import { isDbConfigured } from '@/db/client'
import { getShapeRecord } from '@/lib/geo-ai/data/serverShapes'
import { buildLessonAssessment } from '../domain/lessonQuestions'
import type { AssessmentQuestion, ExerciseSource, GradedTopic, PracticeTopicCode, QuestionDifficulty, TeacherQuestionCategory, TeacherQuestionLevel } from '../domain/question'
import { selectCuratedLessonAssessment } from '../domain/lessonAssessmentRegistry'
import { selectPublishedRemediation, selectPublishedStandardAssessment } from './questionBankRepository'
import { getStudentTeacherExerciseAccess } from './teacherExerciseAccess'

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
  practiceTopicCode?: PracticeTopicCode
  teacherLevel?: TeacherQuestionLevel
  teacherCategory?: TeacherQuestionCategory
  difficulty?: QuestionDifficulty
  studentId?: string
  exerciseId?: string
}): Promise<AssessmentQuestion[]> {
  if (input.source === 'lesson_practice' || input.source === 'self_practice') {
    if (input.blueprint === 'standard' || input.blueprint === 'self-practice-standard-10-v1') {
      const published = await selectPublishedStandardAssessment({
        shapeKey: input.shapeKey,
        practiceTopicCode: input.practiceTopicCode,
        teacherLevel: input.teacherLevel,
        teacherCategory: input.teacherCategory,
        difficulty: input.difficulty,
        excludeQuestionIds: input.excludeQuestionIds,
        allowPartial: input.source === 'self_practice',
      })
      if (published) return published
      if (isDbConfigured()) return []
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
    if (!input.studentId || !input.exerciseId) return []
    const access = await getStudentTeacherExerciseAccess({
      studentId: input.studentId,
      exerciseId: input.exerciseId,
      shapeKey: input.shapeKey,
    })
    if (!access) return []
    const row = access.exercise
    return [{
      id: `teacher-${row.id}`,
      type: row.questionType as AssessmentQuestion['type'],
      topic: (row.topic === 'self' ? 'custom' : row.topic) as GradedTopic,
      prompt: row.prompt,
      options: parseOptions(row.options),
      answer: row.answer,
      hint: row.hint ?? 'Xem lại bài học rồi thử lại.',
      explanation: row.explanation,
      difficulty: row.difficulty as QuestionDifficulty,
      practiceTopicCode: row.practiceTopicCode as PracticeTopicCode | undefined,
    }]
  }

  if (!input.remediationTopic) return []
  return selectPublishedRemediation({
    shapeKey: input.shapeKey,
    topic: input.remediationTopic,
    excludeQuestionIds: input.excludeQuestionIds,
  })
}
