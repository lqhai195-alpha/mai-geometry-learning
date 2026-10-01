import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import { db } from '@/db/client'
import {
  assessmentDefinitions,
  assessmentDefinitionVersions,
  classroomExamParticipants,
  classroomExams,
  classrooms,
  studentSubmissions,
} from '@/db/schema'
import type { LearningSession } from '@/modules/identity/domain/session'
import { parseClassroomExamShapeKeys } from '../domain/exam'
import { reconcileClassroomExam } from './examRepository'
import { finalizeExpiredExamSessions } from './examSubmission'

export async function listManagedClassroomExamSummaries(session: LearningSession) {
  const rows = await db.select({
    id: classroomExams.id,
    classroomId: classroomExams.classroomId,
    classroomName: classrooms.name,
    gradeLevel: classrooms.gradeLevel,
    definitionVersionId: classroomExams.definitionVersionId,
    createdBy: classroomExams.createdBy,
    title: assessmentDefinitions.title,
    instructions: assessmentDefinitions.instructions,
    shapeKey: assessmentDefinitionVersions.shapeKey,
    shapeKeys: assessmentDefinitionVersions.shapeKeys,
    difficulty: assessmentDefinitionVersions.difficulty,
    questionCount: assessmentDefinitionVersions.questionCount,
    openAt: classroomExams.openAt,
    closeAt: classroomExams.closeAt,
    durationSeconds: classroomExams.durationSeconds,
    attemptLimit: classroomExams.attemptLimit,
    resultReleaseMode: classroomExams.resultReleaseMode,
    resultDetailLevel: classroomExams.resultDetailLevel,
    deliveryMode: classroomExams.deliveryMode,
    status: classroomExams.status,
    rosterFrozenAt: classroomExams.rosterFrozenAt,
    createdAt: classroomExams.createdAt,
    updatedAt: classroomExams.updatedAt,
    closedAt: classroomExams.closedAt,
    resultsPublishedAt: classroomExams.resultsPublishedAt,
    archivedAt: classroomExams.archivedAt,
  }).from(classroomExams)
    .innerJoin(classrooms, eq(classrooms.id, classroomExams.classroomId))
    .innerJoin(assessmentDefinitionVersions, eq(assessmentDefinitionVersions.id, classroomExams.definitionVersionId))
    .innerJoin(assessmentDefinitions, eq(assessmentDefinitions.id, assessmentDefinitionVersions.definitionId))
    .where(session.role === 'teacher' ? eq(classrooms.currentTeacherId, session.id) : sql`1 = 1`)
    .orderBy(desc(classroomExams.openAt))

  if (rows.length === 0) return []
  const now = Math.floor(Date.now() / 1000)
  const statuses = new Map<string, string>()
  for (const row of rows) {
    statuses.set(row.id, await reconcileClassroomExam(row, now))
    await finalizeExpiredExamSessions({ now, classroomExamId: row.id })
  }

  const [participantRows, submissionRows] = await Promise.all([
    db.select({
      examId: classroomExamParticipants.classroomExamId,
      count: sql<number>`count(*)`,
    }).from(classroomExamParticipants)
      .where(and(
        inArray(classroomExamParticipants.classroomExamId, rows.map((row) => row.id)),
        eq(classroomExamParticipants.status, 'eligible'),
      ))
      .groupBy(classroomExamParticipants.classroomExamId),
    db.select({
      examId: studentSubmissions.classroomExamId,
      count: sql<number>`count(*)`,
      average: sql<number | null>`avg(case when ${studentSubmissions.total} > 0 then ${studentSubmissions.score} * 10.0 / ${studentSubmissions.total} end)`,
    }).from(studentSubmissions)
      .where(inArray(studentSubmissions.classroomExamId, rows.map((row) => row.id)))
      .groupBy(studentSubmissions.classroomExamId),
  ])
  const participantByExam = new Map(participantRows.map((row) => [row.examId, row.count]))
  const submissionByExam = new Map(submissionRows.map((row) => [row.examId, row]))

  return rows.map((row) => {
    const submissions = submissionByExam.get(row.id)
    return {
      ...row,
      shapeKeys: parseClassroomExamShapeKeys(row.shapeKeys, row.shapeKey),
      status: statuses.get(row.id) ?? row.status,
      participantCount: participantByExam.get(row.id) ?? 0,
      submissionCount: submissions?.count ?? 0,
      averageScore10: submissions?.average === null || submissions?.average === undefined
        ? null
        : Math.round(submissions.average * 10) / 10,
    }
  })
}
