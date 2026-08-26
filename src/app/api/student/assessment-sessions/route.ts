import { NextResponse } from 'next/server'
import { and, desc, eq, inArray } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { assessmentSessionDrafts, assessmentSessions } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { isCoreLessonKey } from '@/modules/curriculum/domain/lesson'
import { studentCanAccessAssignment } from '@/modules/classroom/infrastructure/studentAssignmentAccess'
import { assessmentSessionStartSchema, assessmentUnitKey, parseAssessmentSnapshot, serializeAssessmentSnapshot } from '@/modules/assessment/domain/session'
import { resolveAssessmentAttribution } from '@/modules/assessment/infrastructure/assessmentAttribution'
import { selectQuestionsForSession } from '@/modules/assessment/infrastructure/questionRepository'
import { assessmentSessionDto } from '@/modules/assessment/infrastructure/sessionDto'
import { getStudentTeacherExerciseAccess } from '@/modules/assessment/infrastructure/teacherExerciseAccess'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới được bắt đầu bài đánh giá.' }, { status: auth.status })

  const parsed = assessmentSessionStartSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Yêu cầu bài đánh giá không hợp lệ.' }, { status: 400 })
  const data = parsed.data
  if (data.source === 'classroom_exam') {
    return NextResponse.json({ error: 'Bài kiểm tra phải được bắt đầu từ trang Vào thi.' }, { status: 400 })
  }
  if (!isCoreLessonKey(data.shapeKey)) {
    return NextResponse.json({ error: 'Bài học không thuộc chương trình Khối 7-9.' }, { status: 400 })
  }
  if (data.source === 'remediation' && !data.remediationTopic) {
    return NextResponse.json({ error: 'Cần chọn chủ đề luyện lại.' }, { status: 400 })
  }
  if (data.assignmentId && !await studentCanAccessAssignment({
    studentId: auth.session.id,
    assignmentId: data.assignmentId,
    lessonKey: data.shapeKey,
  })) {
    return NextResponse.json({ error: 'Bài giao không thuộc tài khoản học sinh này.' }, { status: 403 })
  }

  const teacherExerciseAccess = data.source === 'teacher_exercise' && data.exerciseId
    ? await getStudentTeacherExerciseAccess({
        studentId: auth.session.id,
        exerciseId: data.exerciseId,
        shapeKey: data.shapeKey,
      })
    : null
  if (data.source === 'teacher_exercise' && !teacherExerciseAccess) {
    return NextResponse.json({ error: 'Bài tập giáo viên không thuộc lớp của học sinh này.' }, { status: 403 })
  }

  if (data.source === 'self_practice') {
    const requestedUnitKey = assessmentUnitKey({
      source: data.source,
      shapeKey: data.shapeKey,
      practiceTopicCode: data.practiceTopicCode,
      difficulty: data.difficulty,
    })
    const [active] = await db.select().from(assessmentSessions)
      .where(and(
        eq(assessmentSessions.studentId, auth.session.id),
        eq(assessmentSessions.source, 'self_practice'),
        eq(assessmentSessions.status, 'active'),
      ))
      .orderBy(desc(assessmentSessions.createdAt))
      .limit(1)
    if (active) {
      const [draft] = await db.select().from(assessmentSessionDrafts)
        .where(eq(assessmentSessionDrafts.sessionId, active.id)).limit(1)
      const activeDto = assessmentSessionDto(active, draft)
      if (!activeDto) return NextResponse.json({ error: 'Dữ liệu lượt tự luyện đang làm bị lỗi.' }, { status: 500 })
      if (active.shapeKey === data.shapeKey && (!active.assessmentUnitKey || active.assessmentUnitKey === requestedUnitKey)) {
        return NextResponse.json({ session: activeDto, resumed: true })
      }
      return NextResponse.json({
        error: 'Em đang có một lượt tự luyện chưa hoàn thành.',
        code: 'ACTIVE_SELF_PRACTICE',
        activeSession: {
          id: active.id,
          shapeKey: active.shapeKey,
          updatedAt: draft?.updatedAt ?? active.createdAt,
        },
      }, { status: 409 })
    }
  }

  let recentQuestionIds: string[] = []
  if (data.source === 'self_practice') {
    const recentSessions = await db.select({ questionSnapshot: assessmentSessions.questionSnapshot })
      .from(assessmentSessions)
      .where(and(
        eq(assessmentSessions.studentId, auth.session.id),
        eq(assessmentSessions.shapeKey, data.shapeKey),
        eq(assessmentSessions.source, 'self_practice'),
        inArray(assessmentSessions.status, ['submitted', 'auto_submitted']),
      ))
      .orderBy(desc(assessmentSessions.createdAt))
      .limit(3)
    recentQuestionIds = recentSessions.flatMap((session) => (
      parseAssessmentSnapshot(session.questionSnapshot)?.questions.map((question) => question.id) ?? []
    ))
  }

  const questions = await selectQuestionsForSession({
    source: data.source,
    shapeKey: data.shapeKey,
    blueprint: data.source === 'self_practice' ? 'self-practice-standard-10-v1' : data.blueprint,
    remediationTopic: data.remediationTopic,
    excludeQuestionIds: [...new Set([...data.excludeQuestionIds, ...recentQuestionIds])],
    practiceTopicCode: data.practiceTopicCode,
    difficulty: data.difficulty,
    studentId: auth.session.id,
    exerciseId: data.exerciseId ?? undefined,
  })
  if (questions.length === 0) {
    return NextResponse.json({ error: 'Chưa có bộ câu hỏi phù hợp.' }, { status: 422 })
  }
  if (data.source === 'self_practice' && questions.length !== 10) {
    return NextResponse.json({ error: 'Chủ đề này chưa có đủ 10 câu hỏi đã được duyệt.' }, { status: 422 })
  }

  const now = Math.floor(Date.now() / 1000)
  const attribution = teacherExerciseAccess
    ? {
        teacherId: teacherExerciseAccess.teacherId,
        classroomId: teacherExerciseAccess.classroomId,
        academicYearId: teacherExerciseAccess.academicYearId,
        source: 'teacher_exercise' as const,
      }
    : await resolveAssessmentAttribution({
        studentId: auth.session.id,
        assignmentId: data.assignmentId,
      })
  const session = {
    id: crypto.randomUUID(),
    studentId: auth.session.id,
    shapeKey: data.shapeKey,
    source: data.source,
    blueprint: data.source === 'self_practice' ? 'self-practice-standard-10-v1' : data.blueprint,
    assessmentUnitKey: assessmentUnitKey({
      source: data.source,
      shapeKey: data.shapeKey,
      assignmentId: data.assignmentId,
      exerciseId: data.exerciseId,
      remediationTopic: data.remediationTopic,
      practiceTopicCode: data.practiceTopicCode,
      difficulty: data.difficulty,
    }),
    assignmentId: data.assignmentId ?? null,
    exerciseId: data.exerciseId ?? null,
    definitionVersionId: null,
    classroomExamId: null,
    teacherIdAtStart: attribution.teacherId,
    classroomIdAtStart: attribution.classroomId,
    academicYearIdAtStart: attribution.academicYearId,
    attributionSource: attribution.source,
    questionSnapshot: serializeAssessmentSnapshot(questions),
    status: 'active',
    startedAt: now,
    deadlineAt: null,
    attemptNumber: 1,
    idempotencyKey: null,
    expiresAt: data.source === 'self_practice' ? now + 10 * 365 * 24 * 60 * 60 : now + 2 * 60 * 60,
  }
  const draft = {
    sessionId: session.id,
    answers: '{}',
    currentQuestionId: null,
    answeredCount: 0,
    revision: 0,
    updatedAt: now,
  }
  await db.transaction(async (tx) => {
    await tx.insert(assessmentSessions).values(session)
    await tx.insert(assessmentSessionDrafts).values(draft)
  })

  return NextResponse.json({
    session: assessmentSessionDto({ ...session, submittedAt: null, createdAt: now }, draft),
  }, { status: 201 })
}
