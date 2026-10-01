import { NextResponse } from 'next/server'
import { db, isDbConfigured } from '@/db/client'
import {
  assessmentSessionDrafts,
  assessmentSessions,
  classroomExams,
  learningUsers,
  parentNotificationDeliveries,
  studentSubmissions,
} from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { and, desc, eq } from 'drizzle-orm'
import { gradeAssessment } from '@/modules/assessment/domain/grading'
import {
  assessmentSubmissionSchema,
  getAssessmentSessionAccess,
  parseAssessmentSnapshot,
} from '@/modules/assessment/domain/session'
import {
  createParentNotificationDeliveryRow,
  processParentNotificationDelivery,
} from '@/modules/assessment/infrastructure/parentNotificationOutbox'
import { finalizeExpiredLessonPracticeSession } from '@/modules/assessment/infrastructure/lessonPracticeSubmission'
import type { ParentNotificationStatus } from '@/services/notification'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới nộp kết quả học tập.' }, { status: auth.status })

  const parsed = assessmentSubmissionSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Kết quả không hợp lệ.' }, { status: 400 })
  const data = parsed.data
  const [session] = await db.select().from(assessmentSessions)
    .where(eq(assessmentSessions.id, data.sessionId))
    .limit(1)
  if (!session) return NextResponse.json({ error: 'Không tìm thấy phiên làm bài của học sinh.' }, { status: 404 })

  const sessionAccess = getAssessmentSessionAccess({
    ownerStudentId: session.studentId,
    requestingStudentId: auth.session.id,
    source: session.source,
    status: session.status,
    expiresAt: session.expiresAt,
    deadlineAt: session.deadlineAt,
    now: Math.floor(Date.now() / 1000),
  })
  if (sessionAccess === 'not_found') {
    return NextResponse.json({ error: 'Không tìm thấy phiên làm bài của học sinh.' }, { status: 404 })
  }
  if (sessionAccess === 'submitted') {
    const [existing] = await db.select().from(studentSubmissions)
      .where(eq(studentSubmissions.assessmentSessionId, session.id)).limit(1)
    const existingSnapshot = parseAssessmentSnapshot(session.questionSnapshot)
    let existingResult = null
    if (existing && existingSnapshot) {
      try {
        existingResult = gradeAssessment(existingSnapshot.questions, JSON.parse(existing.answers))
      } catch {
        existingResult = null
      }
    }
    return NextResponse.json({
      ok: true,
      repeated: true,
      submissionId: existing?.id ?? null,
      result: existing?.resultReleaseState === 'hidden' ? null : existingResult,
      resultPending: existing?.resultReleaseState === 'hidden',
    })
  }
  if (sessionAccess === 'expired') {
    if (session.source === 'lesson_practice') {
      const finalized = await finalizeExpiredLessonPracticeSession(session, Math.floor(Date.now() / 1000))
      if (finalized) return NextResponse.json({ ok: true, autoSubmitted: true, ...finalized })
    }
    await db.update(assessmentSessions).set({ status: 'expired' }).where(eq(assessmentSessions.id, session.id))
    return NextResponse.json({ error: 'Phiên làm bài đã hết hạn. Hãy bắt đầu lượt mới.' }, { status: 410 })
  }
  if (sessionAccess !== 'active') {
    return NextResponse.json({ error: 'Phiên làm bài không còn hợp lệ.' }, { status: 409 })
  }

  const snapshot = parseAssessmentSnapshot(session.questionSnapshot)
  if (!snapshot || snapshot.questions.length === 0) {
    return NextResponse.json({ error: 'Dữ liệu phiên làm bài bị lỗi.' }, { status: 500 })
  }
  const questions = snapshot.questions

  const result = gradeAssessment(questions, data.answers)
  let resultReleaseState = 'full_review'
  if (session.classroomExamId) {
    const [exam] = await db.select({
      status: classroomExams.status,
      resultDetailLevel: classroomExams.resultDetailLevel,
    }).from(classroomExams).where(eq(classroomExams.id, session.classroomExamId)).limit(1)
    resultReleaseState = exam?.status === 'results_published'
      ? exam.resultDetailLevel
      : 'hidden'
  }

  // Get remediationAttempts count if this is a remediation submission
  let remediationAttempts = 0
  if (session.source === 'remediation') {
    const previousAttempts = await db
      .select({ remediationAttempts: studentSubmissions.remediationAttempts })
      .from(studentSubmissions)
      .where(and(
        eq(studentSubmissions.studentId, auth.session.id),
        eq(studentSubmissions.shapeKey, session.shapeKey),
        eq(studentSubmissions.source, 'remediation'),
      ))
      .orderBy(desc(studentSubmissions.createdAt))
      .limit(1)
    remediationAttempts = (previousAttempts[0]?.remediationAttempts || 0) + 1
  }

  // Insert submission record
  const submissionId = crypto.randomUUID()
  const submittedAt = Math.floor(Date.now() / 1000)
  const [notificationStudent] = session.source === 'lesson_practice'
    ? await db.select({
      parentEmail: learningUsers.parentEmail,
      phoneNumber: learningUsers.phoneNumber,
    }).from(learningUsers).where(eq(learningUsers.id, auth.session.id)).limit(1)
    : []
  const notificationDelivery = session.source === 'lesson_practice'
    ? createParentNotificationDeliveryRow({
      submissionId,
      parentEmail: notificationStudent?.parentEmail,
      phoneNumber: notificationStudent?.phoneNumber,
      now: submittedAt,
    })
    : null
  try {
    await db.transaction(async (tx) => {
      const updated = await tx.update(assessmentSessions)
        .set({ status: 'submitted', submittedAt })
        .where(and(eq(assessmentSessions.id, session.id), eq(assessmentSessions.status, 'active')))
        .returning({ id: assessmentSessions.id })
      if (updated.length !== 1) throw new Error('ASSESSMENT_SESSION_ALREADY_CLOSED')

      await tx.insert(studentSubmissions).values({
        id: submissionId,
        studentId: auth.session.id,
        shapeKey: session.shapeKey,
        source: session.source,
        assessmentUnitKey: session.assessmentUnitKey,
        exerciseId: session.exerciseId,
        assignmentId: session.assignmentId,
        definitionVersionId: session.definitionVersionId,
        classroomExamId: session.classroomExamId,
        assessmentSessionId: session.id,
        teacherIdAtSubmission: session.teacherIdAtStart,
        classroomIdAtSubmission: session.classroomIdAtStart,
        academicYearIdAtSubmission: session.academicYearIdAtStart,
        attributionSource: session.attributionSource,
        score: result.score,
        total: result.total,
        weakTopics: JSON.stringify(result.weakTopics),
        answers: JSON.stringify(data.answers),
        selfAssessment: data.selfAssessment || null,
        submissionReason: 'manual',
        resultReleaseState,
        remediationAttempts,
        parentNotified: 0,
      })
      if (notificationDelivery) {
        await tx.insert(parentNotificationDeliveries).values(notificationDelivery)
      }
      await tx.delete(assessmentSessionDrafts).where(eq(assessmentSessionDrafts.sessionId, session.id))
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'ASSESSMENT_SESSION_ALREADY_CLOSED') {
      return NextResponse.json({ error: 'Phiên làm bài này vừa được nộp ở nơi khác.' }, { status: 409 })
    }
    throw error
  }

  let parentNotificationStatus: ParentNotificationStatus | 'not_applicable' = notificationDelivery?.status ?? 'not_applicable'
  if (notificationDelivery?.status === 'queued') {
    try {
      const delivery = await processParentNotificationDelivery({
        deliveryId: notificationDelivery.id,
        now: submittedAt,
      })
      parentNotificationStatus = delivery.status ?? 'queued'
    } catch {
      // Submission success is independent of the provider. The durable queued
      // row remains available for retry and no child/parent PII is logged.
      console.error('[notification] queued delivery could not be processed')
      parentNotificationStatus = 'queued'
    }
  }

  return NextResponse.json({
    ok: true,
    submissionId,
    result: resultReleaseState === 'hidden' ? null : result,
    resultPending: resultReleaseState === 'hidden',
    parentNotificationStatus,
  })
}
