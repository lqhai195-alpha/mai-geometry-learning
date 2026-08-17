import { NextResponse } from 'next/server'
import { and, desc, eq, inArray, or } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import {
  assessmentDefinitions,
  assessmentDefinitionVersions,
  assessmentSessions,
  classroomExamParticipants,
  classroomExams,
  classroomMemberships,
  classrooms,
  studentSubmissions,
} from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { parseClassroomExamShapeKeys } from '@/modules/assessment/domain/exam'
import { reconcileClassroomExam } from '@/modules/assessment/infrastructure/examRepository'
import { finalizeExpiredExamSessions } from '@/modules/assessment/infrastructure/examSubmission'

export const runtime = 'nodejs'

export async function GET() {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới mở trang Vào thi.' }, { status: auth.status })
  const [memberships, participantRows] = await Promise.all([
    db.select({ classroomId: classroomMemberships.classroomId }).from(classroomMemberships).where(and(
      eq(classroomMemberships.studentId, auth.session.id),
      eq(classroomMemberships.status, 'active'),
      eq(classroomMemberships.isPrimary, 1),
    )),
    db.select({ examId: classroomExamParticipants.classroomExamId }).from(classroomExamParticipants).where(and(
      eq(classroomExamParticipants.studentId, auth.session.id),
      eq(classroomExamParticipants.status, 'eligible'),
    )),
  ])
  const classroomIds = memberships.map((membership) => membership.classroomId)
  const participantExamIds = participantRows.map((participant) => participant.examId)
  if (classroomIds.length === 0 && participantExamIds.length === 0) return NextResponse.json({ exams: [], serverNow: Math.floor(Date.now() / 1000) })
  const conditions = []
  if (classroomIds.length > 0) conditions.push(inArray(classroomExams.classroomId, classroomIds))
  if (participantExamIds.length > 0) conditions.push(inArray(classroomExams.id, participantExamIds))
  const rows = await db.select({
    id: classroomExams.id,
    classroomId: classroomExams.classroomId,
    classroomName: classrooms.name,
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
    resultDetailLevel: classroomExams.resultDetailLevel,
    status: classroomExams.status,
    definitionVersionId: classroomExams.definitionVersionId,
    createdBy: classroomExams.createdBy,
    resultReleaseMode: classroomExams.resultReleaseMode,
    deliveryMode: classroomExams.deliveryMode,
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
    .where(or(...conditions))
    .orderBy(desc(classroomExams.openAt))
  const now = Math.floor(Date.now() / 1000)
  await finalizeExpiredExamSessions({ now, studentId: auth.session.id })
  const exams = await Promise.all(rows.map(async (exam) => {
    const status = await reconcileClassroomExam(exam, now)
    const [submission, activeSession] = await Promise.all([
      db.select({
        id: studentSubmissions.id,
        score: studentSubmissions.score,
        total: studentSubmissions.total,
        createdAt: studentSubmissions.createdAt,
        resultReleaseState: studentSubmissions.resultReleaseState,
      }).from(studentSubmissions).where(and(
        eq(studentSubmissions.classroomExamId, exam.id),
        eq(studentSubmissions.studentId, auth.session.id),
      )).orderBy(desc(studentSubmissions.createdAt)).limit(1),
      db.select({ id: assessmentSessions.id, deadlineAt: assessmentSessions.deadlineAt })
        .from(assessmentSessions).where(and(
          eq(assessmentSessions.classroomExamId, exam.id),
          eq(assessmentSessions.studentId, auth.session.id),
          eq(assessmentSessions.status, 'active'),
        )).orderBy(desc(assessmentSessions.createdAt)).limit(1),
    ])
    return {
      id: exam.id,
      classroomId: exam.classroomId,
      classroomName: exam.classroomName,
      title: exam.title,
      instructions: exam.instructions,
      shapeKey: exam.shapeKey,
      shapeKeys: parseClassroomExamShapeKeys(exam.shapeKeys, exam.shapeKey),
      difficulty: exam.difficulty,
      questionCount: exam.questionCount,
      openAt: exam.openAt,
      closeAt: exam.closeAt,
      durationSeconds: exam.durationSeconds,
      status,
      activeSession: activeSession[0] ?? null,
      submission: submission[0] ? {
        id: submission[0].id,
        score: submission[0].resultReleaseState === 'hidden' ? null : submission[0].score,
        total: submission[0].resultReleaseState === 'hidden' ? null : submission[0].total,
        submittedAt: submission[0].createdAt,
        resultReleaseState: submission[0].resultReleaseState,
      } : null,
    }
  }))
  return NextResponse.json({ exams, serverNow: now })
}
