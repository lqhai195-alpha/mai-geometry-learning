import { NextResponse } from 'next/server'
import { and, desc, eq, sql } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import {
  assessmentDefinitionVersions,
  assessmentSessionDrafts,
  assessmentSessions,
  classroomExamParticipants,
  classroomExams,
  classrooms,
  studentSubmissions,
} from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { examAttemptDeadline } from '@/modules/assessment/domain/exam'
import { assessmentUnitKey, parseAssessmentSnapshot } from '@/modules/assessment/domain/session'
import { freezeExamRoster, reconcileClassroomExam } from '@/modules/assessment/infrastructure/examRepository'
import { assessmentSessionDto } from '@/modules/assessment/infrastructure/sessionDto'

export const runtime = 'nodejs'

export async function POST(_request: Request, context: { params: Promise<{ examId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới bắt đầu bài kiểm tra.' }, { status: auth.status })
  const { examId } = await context.params
  const [exam] = await db.select({
    id: classroomExams.id,
    classroomId: classroomExams.classroomId,
    definitionVersionId: classroomExams.definitionVersionId,
    createdBy: classroomExams.createdBy,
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
    teacherId: classrooms.currentTeacherId,
    legacyTeacherId: classrooms.teacherId,
    academicYearId: classrooms.academicYearId,
    classroomName: classrooms.name,
    shapeKey: assessmentDefinitionVersions.shapeKey,
    questionSnapshot: assessmentDefinitionVersions.questionSnapshot,
    questionCount: assessmentDefinitionVersions.questionCount,
  }).from(classroomExams)
    .innerJoin(classrooms, eq(classrooms.id, classroomExams.classroomId))
    .innerJoin(assessmentDefinitionVersions, eq(assessmentDefinitionVersions.id, classroomExams.definitionVersionId))
    .where(eq(classroomExams.id, examId)).limit(1)
  if (!exam) return NextResponse.json({ error: 'Không tìm thấy bài kiểm tra.' }, { status: 404 })
  const now = Math.floor(Date.now() / 1000)
  const status = await reconcileClassroomExam(exam, now)
  if (status !== 'open') return NextResponse.json({ error: status === 'scheduled' ? 'Bài kiểm tra chưa đến giờ mở.' : 'Bài kiểm tra đã kết thúc.' }, { status: 409 })
  if (!exam.rosterFrozenAt) await freezeExamRoster(exam.id, exam.classroomId, now)
  const [participant] = await db.select({ id: classroomExamParticipants.id, status: classroomExamParticipants.status }).from(classroomExamParticipants).where(and(
    eq(classroomExamParticipants.classroomExamId, exam.id),
    eq(classroomExamParticipants.studentId, auth.session.id),
  )).limit(1)
  if (participant && participant.status !== 'eligible') return NextResponse.json({ error: 'Tài khoản của em không được làm bài kiểm tra này.' }, { status: 403 })
  if (!participant) {
    await db.insert(classroomExamParticipants).values({
      id: crypto.randomUUID(), classroomExamId: exam.id, studentId: auth.session.id,
      membershipId: null, status: 'eligible', addedAt: now, updatedAt: now,
    }).onConflictDoNothing()
    const [current] = await db.select({ status: classroomExamParticipants.status }).from(classroomExamParticipants).where(and(
      eq(classroomExamParticipants.classroomExamId, exam.id),
      eq(classroomExamParticipants.studentId, auth.session.id),
    )).limit(1)
    if (current?.status !== 'eligible') return NextResponse.json({ error: 'Tài khoản của em không được làm bài kiểm tra này.' }, { status: 403 })
  }

  const [existing] = await db.select().from(assessmentSessions).where(and(
    eq(assessmentSessions.classroomExamId, exam.id),
    eq(assessmentSessions.studentId, auth.session.id),
    eq(assessmentSessions.status, 'active'),
  )).orderBy(desc(assessmentSessions.createdAt)).limit(1)
  if (existing) {
    const [draft] = await db.select().from(assessmentSessionDrafts).where(eq(assessmentSessionDrafts.sessionId, existing.id)).limit(1)
    return NextResponse.json({ session: assessmentSessionDto(existing, draft), serverNow: now, resumed: true })
  }
  const [attemptStats] = await db.select({ count: sql<number>`count(*)` }).from(studentSubmissions).where(and(
    eq(studentSubmissions.classroomExamId, exam.id),
    eq(studentSubmissions.studentId, auth.session.id),
  ))
  const attemptNumber = (attemptStats?.count ?? 0) + 1
  if (attemptNumber > exam.attemptLimit) return NextResponse.json({ error: 'Em đã sử dụng hết số lượt làm bài.' }, { status: 409 })
  const snapshot = parseAssessmentSnapshot(exam.questionSnapshot)
  if (!snapshot || snapshot.questions.length !== exam.questionCount) return NextResponse.json({ error: 'Dữ liệu đề kiểm tra bị lỗi.' }, { status: 500 })
  const deadlineAt = examAttemptDeadline({ startedAt: now, durationSeconds: exam.durationSeconds, closeAt: exam.closeAt })
  const session = {
    id: crypto.randomUUID(),
    studentId: auth.session.id,
    shapeKey: exam.shapeKey,
    source: 'classroom_exam',
    blueprint: 'classroom-exam-configurable-v2',
    assessmentUnitKey: assessmentUnitKey({ source: 'classroom_exam', shapeKey: exam.shapeKey, classroomExamId: exam.id }),
    assignmentId: null,
    exerciseId: null,
    definitionVersionId: exam.definitionVersionId,
    classroomExamId: exam.id,
    teacherIdAtStart: exam.teacherId ?? exam.legacyTeacherId,
    classroomIdAtStart: exam.classroomId,
    academicYearIdAtStart: exam.academicYearId,
    attributionSource: 'classroom_exam_roster',
    questionSnapshot: exam.questionSnapshot,
    status: 'active',
    startedAt: now,
    deadlineAt,
    attemptNumber,
    idempotencyKey: `classroom_exam:${exam.id}:${auth.session.id}:${attemptNumber}`,
    expiresAt: deadlineAt,
    createdAt: now,
    submittedAt: null,
  }
  const draft = { sessionId: session.id, answers: '{}', currentQuestionId: null, answeredCount: 0, revision: 0, updatedAt: now }
  try {
    await db.transaction(async (tx) => {
      await tx.insert(assessmentSessions).values(session)
      await tx.insert(assessmentSessionDrafts).values(draft)
    })
  } catch {
    const [raced] = await db.select().from(assessmentSessions).where(eq(assessmentSessions.idempotencyKey, session.idempotencyKey)).limit(1)
    if (!raced) throw new Error('EXAM_SESSION_CREATE_FAILED')
    const [racedDraft] = await db.select().from(assessmentSessionDrafts).where(eq(assessmentSessionDrafts.sessionId, raced.id)).limit(1)
    return NextResponse.json({ session: assessmentSessionDto(raced, racedDraft), serverNow: now, resumed: true })
  }
  return NextResponse.json({ session: assessmentSessionDto(session, draft), serverNow: now }, { status: 201 })
}
