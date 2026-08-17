import { inArray } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { studentSubmissions } from '@/db/schema'
import {
  summarizeLatestExamAttempts,
  summarizeLatestPracticeAttempts,
  type StudentExamSummary,
  type StudentPracticeSummary,
} from '../domain/practiceMetrics'

export async function getStudentAssessmentSummaries(studentIds: string[]): Promise<{
  practice: Map<string, StudentPracticeSummary>
  exams: Map<string, StudentExamSummary>
}> {
  if (!isDbConfigured()) throw new Error('Database chưa cấu hình.')
  if (studentIds.length === 0) return { practice: new Map(), exams: new Map() }

  const rows = await db.select({
    id: studentSubmissions.id,
    studentId: studentSubmissions.studentId,
    shapeKey: studentSubmissions.shapeKey,
    source: studentSubmissions.source,
    assessmentUnitKey: studentSubmissions.assessmentUnitKey,
    exerciseId: studentSubmissions.exerciseId,
    assignmentId: studentSubmissions.assignmentId,
    score: studentSubmissions.score,
    total: studentSubmissions.total,
    createdAt: studentSubmissions.createdAt,
  }).from(studentSubmissions)
    .where(inArray(studentSubmissions.studentId, studentIds))

  return {
    practice: summarizeLatestPracticeAttempts(rows),
    exams: summarizeLatestExamAttempts(rows),
  }
}

export async function getStudentPracticeSummaries(studentIds: string[]): Promise<Map<string, StudentPracticeSummary>> {
  return (await getStudentAssessmentSummaries(studentIds)).practice
}
