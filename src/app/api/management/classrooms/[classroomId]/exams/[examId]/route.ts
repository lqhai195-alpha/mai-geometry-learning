import { and, desc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db, isDbConfigured } from '@/db/client'
import {
  assessmentDefinitions,
  assessmentDefinitionVersions,
  assessmentSessions,
  classroomExamParticipants,
  classroomExams,
  learningUsers,
  studentSubmissions,
} from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { parseClassroomExamShapeKeys } from '@/modules/assessment/domain/exam'
import { parseAssessmentSnapshot } from '@/modules/assessment/domain/session'
import { findManagedClassroom, reconcileClassroomExam } from '@/modules/assessment/infrastructure/examRepository'
import { finalizeExpiredExamSessions } from '@/modules/assessment/infrastructure/examSubmission'

export const runtime = 'nodejs'

export async function GET(_request: Request, context: { params: Promise<{ classroomId: string; examId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) {
    return NextResponse.json({ error: 'Tài khoản không có quyền xem bài kiểm tra.' }, { status: auth.ok ? 403 : auth.status })
  }
  const { classroomId, examId } = await context.params
  const classroom = await findManagedClassroom(auth.session, classroomId)
  if (!classroom) return NextResponse.json({ error: 'Không tìm thấy lớp thuộc phạm vi quản lý.' }, { status: 404 })
  const [exam] = await db.select({
    id: classroomExams.id,
    classroomId: classroomExams.classroomId,
    definitionVersionId: classroomExams.definitionVersionId,
    createdBy: classroomExams.createdBy,
    title: assessmentDefinitions.title,
    instructions: assessmentDefinitions.instructions,
    shapeKey: assessmentDefinitionVersions.shapeKey,
    shapeKeys: assessmentDefinitionVersions.shapeKeys,
    difficulty: assessmentDefinitionVersions.difficulty,
    questionSnapshot: assessmentDefinitionVersions.questionSnapshot,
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
    .innerJoin(assessmentDefinitionVersions, eq(assessmentDefinitionVersions.id, classroomExams.definitionVersionId))
    .innerJoin(assessmentDefinitions, eq(assessmentDefinitions.id, assessmentDefinitionVersions.definitionId))
    .where(and(eq(classroomExams.id, examId), eq(classroomExams.classroomId, classroomId)))
    .limit(1)
  if (!exam) return NextResponse.json({ error: 'Không tìm thấy bài kiểm tra.' }, { status: 404 })

  const now = Math.floor(Date.now() / 1000)
  const status = await reconcileClassroomExam(exam, now)
  await finalizeExpiredExamSessions({ now, classroomExamId: examId })
  const [participants, submissions, sessions] = await Promise.all([
    db.select({
      studentId: classroomExamParticipants.studentId,
      name: learningUsers.name,
      username: learningUsers.username,
      participantStatus: classroomExamParticipants.status,
      addedAt: classroomExamParticipants.addedAt,
    }).from(classroomExamParticipants)
      .innerJoin(learningUsers, eq(learningUsers.id, classroomExamParticipants.studentId))
      .where(eq(classroomExamParticipants.classroomExamId, examId))
      .orderBy(learningUsers.name),
    db.select({
      id: studentSubmissions.id,
      studentId: studentSubmissions.studentId,
      score: studentSubmissions.score,
      total: studentSubmissions.total,
      submissionReason: studentSubmissions.submissionReason,
      createdAt: studentSubmissions.createdAt,
    }).from(studentSubmissions)
      .where(eq(studentSubmissions.classroomExamId, examId))
      .orderBy(desc(studentSubmissions.createdAt)),
    db.select({
      studentId: assessmentSessions.studentId,
      status: assessmentSessions.status,
      startedAt: assessmentSessions.startedAt,
      deadlineAt: assessmentSessions.deadlineAt,
    }).from(assessmentSessions)
      .where(eq(assessmentSessions.classroomExamId, examId))
      .orderBy(desc(assessmentSessions.createdAt)),
  ])
  const submissionByStudent = new Map(submissions.map((submission) => [submission.studentId, submission]))
  const sessionByStudent = new Map(sessions.map((session) => [session.studentId, session]))
  const roster = participants.map((participant) => ({
    ...participant,
    session: sessionByStudent.get(participant.studentId) ?? null,
    submission: submissionByStudent.get(participant.studentId) ?? null,
  }))
  const { questionSnapshot, ...examMetadata } = exam
  return NextResponse.json({
    classroom: { id: classroom.id, name: classroom.name, gradeLevel: classroom.gradeLevel },
    exam: { ...examMetadata, shapeKeys: parseClassroomExamShapeKeys(exam.shapeKeys, exam.shapeKey), status },
    questions: parseAssessmentSnapshot(questionSnapshot)?.questions ?? [],
    roster,
    serverNow: now,
  })
}
