import { inArray } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { studentSubmissions } from '@/db/schema'
import {
  summarizeLatestPracticeAttempts,
  type StudentPracticeSummary,
} from '../domain/practiceMetrics'

export async function getStudentPracticeSummaries(studentIds: string[]): Promise<Map<string, StudentPracticeSummary>> {
  if (!isDbConfigured()) throw new Error('Database chưa cấu hình.')
  if (studentIds.length === 0) return new Map()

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

  return summarizeLatestPracticeAttempts(rows)
}
