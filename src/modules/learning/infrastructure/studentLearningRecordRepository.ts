import { eq } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { studentLessonProgress, studentSubmissions } from '@/db/schema'
import { orderLearningPathLessons } from '@/modules/curriculum/domain/learningPath'
import { legacyCurriculumAdapter } from '@/modules/curriculum/infrastructure/legacyCurriculumAdapter'
import {
  buildStudentLearningRecord,
  type LearningRecordAttemptRow,
  type StudentLearningRecord,
} from '../domain/studentLearningRecord'

function parseStringArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value) as unknown
    return Array.isArray(parsed) && parsed.every((item) => typeof item === 'string') ? parsed : []
  } catch {
    return []
  }
}

export async function getStudentLearningRecord(studentId: string): Promise<StudentLearningRecord> {
  if (!isDbConfigured()) throw new Error('Database chưa cấu hình.')

  const [progressRows, submissionRows] = await Promise.all([
    db.select({
      lessonKey: studentLessonProgress.lessonKey,
      contextKey: studentLessonProgress.contextKey,
      status: studentLessonProgress.status,
      percent: studentLessonProgress.percent,
      lastActivityAt: studentLessonProgress.lastActivityAt,
      completedAt: studentLessonProgress.completedAt,
    }).from(studentLessonProgress)
      .where(eq(studentLessonProgress.studentId, studentId)),
    db.select({
      id: studentSubmissions.id,
      studentId: studentSubmissions.studentId,
      shapeKey: studentSubmissions.shapeKey,
      source: studentSubmissions.source,
      assessmentUnitKey: studentSubmissions.assessmentUnitKey,
      exerciseId: studentSubmissions.exerciseId,
      assignmentId: studentSubmissions.assignmentId,
      score: studentSubmissions.score,
      total: studentSubmissions.total,
      weakTopics: studentSubmissions.weakTopics,
      selfAssessment: studentSubmissions.selfAssessment,
      createdAt: studentSubmissions.createdAt,
    }).from(studentSubmissions)
      .where(eq(studentSubmissions.studentId, studentId)),
  ])

  const lessonDefinitions = orderLearningPathLessons(legacyCurriculumAdapter.listCoreLessons())
    .map((lesson) => ({
      key: lesson.key,
      title: lesson.title,
      shortTitle: lesson.shortTitle,
      band: lesson.band,
    }))
  const attempts: LearningRecordAttemptRow[] = submissionRows.map((row) => ({
    ...row,
    weakTopics: parseStringArray(row.weakTopics),
  }))

  return buildStudentLearningRecord({
    studentId,
    lessonDefinitions,
    progressRows,
    attemptRows: attempts,
  })
}
