import { z } from 'zod'
import { LESSON_PRACTICE_DURATION_SECONDS } from '../domain/practiceTime'
import { isCoreLessonKey } from '@/modules/curriculum/domain/lesson'
import { studentCanAccessAssignment } from '@/modules/classroom/infrastructure/studentAssignmentAccess'
import {
  assessmentSessionStartSchema,
  assessmentUnitKey,
  parseAssessmentSnapshot,
  serializeAssessmentSnapshot,
} from '../domain/session'
import { resolveAssessmentAttribution } from '../infrastructure/assessmentAttribution'
import { selectQuestionsForSession } from '../infrastructure/questionRepository'
import { assessmentSessionDto } from '../infrastructure/sessionDto'
import { finalizeExpiredLessonPracticeSession } from '../infrastructure/lessonPracticeSubmission'
import { getStudentTeacherExerciseAccess } from '../infrastructure/teacherExerciseAccess'
import {
  createAssessmentSession,
  findActiveLessonPracticeSession,
  findActiveSelfPracticeSession,
  listRecentSelfPracticeSnapshots,
  setLessonPracticeDeadline,
} from '../infrastructure/practiceSessionRepository'

export type AssessmentStartInput = z.infer<typeof assessmentSessionStartSchema>
type AssessmentSessionView = NonNullable<ReturnType<typeof assessmentSessionDto>>

export type StartPracticeSessionResult =
  | { ok: true; session: AssessmentSessionView; resumed?: boolean }
  | { ok: false; status: 400 | 403 | 409 | 422 | 500; error: string; code?: string; activeSession?: { id: string; shapeKey: string; updatedAt: number } }

export async function startPracticeSession(input: {
  studentId: string
  data: AssessmentStartInput
}): Promise<StartPracticeSessionResult> {
  const { studentId, data } = input
  if (data.source === 'classroom_exam') {
    return { ok: false, status: 400, error: 'Bài kiểm tra phải được bắt đầu từ trang Vào thi.' }
  }
  if (!isCoreLessonKey(data.shapeKey)) {
    return { ok: false, status: 400, error: 'Bài học không thuộc chương trình Khối 7-9.' }
  }
  if (data.source === 'remediation' && !data.remediationTopic) {
    return { ok: false, status: 400, error: 'Cần chọn chủ đề luyện lại.' }
  }
  if (data.assignmentId && !await studentCanAccessAssignment({ studentId, assignmentId: data.assignmentId, lessonKey: data.shapeKey })) {
    return { ok: false, status: 403, error: 'Bài giao không thuộc tài khoản học sinh này.' }
  }

  const teacherExerciseAccess = data.source === 'teacher_exercise' && data.exerciseId
    ? await getStudentTeacherExerciseAccess({ studentId, exerciseId: data.exerciseId, shapeKey: data.shapeKey })
    : null
  if (data.source === 'teacher_exercise' && !teacherExerciseAccess) {
    return { ok: false, status: 403, error: 'Bài tập giáo viên không thuộc lớp của học sinh này.' }
  }

  if (data.source === 'lesson_practice') {
    const active = await findActiveLessonPracticeSession(studentId, data.shapeKey, data.assignmentId ?? null)
    if (active) {
      const now = Math.floor(Date.now() / 1000)
      const activeSession = active.session.deadlineAt === null
        ? await setLessonPracticeDeadline(active.session.id, (active.session.startedAt ?? active.session.createdAt) + LESSON_PRACTICE_DURATION_SECONDS) ?? active.session
        : active.session
      if (activeSession.status === 'active' && (activeSession.deadlineAt ?? activeSession.expiresAt) <= now) {
        await finalizeExpiredLessonPracticeSession(activeSession, now)
      } else if (activeSession.status === 'active') {
        const activeDto = assessmentSessionDto(activeSession, active.draft)
        if (!activeDto) return { ok: false, status: 500, error: 'Dữ liệu lượt luyện tập đang làm bị lỗi.' }
        return { ok: true, session: activeDto, resumed: true }
      }
    }
  }

  if (data.source === 'self_practice') {
    const requestedUnitKey = assessmentUnitKey({
      source: data.source,
      shapeKey: data.shapeKey,
      practiceTopicCode: data.practiceTopicCode,
      teacherLevel: data.teacherLevel,
      teacherCategory: data.teacherCategory,
      difficulty: data.difficulty,
    })
    const active = await findActiveSelfPracticeSession(studentId)
    if (active) {
      const activeDto = assessmentSessionDto(active.session, active.draft)
      if (!activeDto) return { ok: false, status: 500, error: 'Dữ liệu lượt tự luyện đang làm bị lỗi.' }
      if (active.session.shapeKey === data.shapeKey && (!active.session.assessmentUnitKey || active.session.assessmentUnitKey === requestedUnitKey)) {
        return { ok: true, session: activeDto, resumed: true }
      }
      return {
        ok: false,
        status: 409,
        error: 'Em đang có một lượt tự luyện chưa hoàn thành.',
        code: 'ACTIVE_SELF_PRACTICE',
        activeSession: { id: active.session.id, shapeKey: active.session.shapeKey, updatedAt: active.draft?.updatedAt ?? active.session.createdAt },
      }
    }
  }

  let recentQuestionIds: string[] = []
  if (data.source === 'self_practice') {
    const recentSessions = await listRecentSelfPracticeSnapshots(studentId, data.shapeKey)
    recentQuestionIds = recentSessions.flatMap((session) => parseAssessmentSnapshot(session.questionSnapshot)?.questions.map((question) => question.id) ?? [])
  }

  const questions = await selectQuestionsForSession({
    source: data.source,
    shapeKey: data.shapeKey,
    blueprint: data.source === 'self_practice' ? 'self-practice-standard-10-v1' : data.blueprint,
    remediationTopic: data.remediationTopic,
    excludeQuestionIds: [...new Set([...data.excludeQuestionIds, ...recentQuestionIds])],
    practiceTopicCode: data.practiceTopicCode,
    teacherLevel: data.teacherLevel,
    teacherCategory: data.teacherCategory,
    difficulty: data.difficulty,
    studentId,
    exerciseId: data.exerciseId ?? undefined,
  })
  if (questions.length === 0) return { ok: false, status: 422, error: 'Chưa có bộ câu hỏi phù hợp.' }

  const now = Math.floor(Date.now() / 1000)
  const attribution = teacherExerciseAccess
    ? { teacherId: teacherExerciseAccess.teacherId, classroomId: teacherExerciseAccess.classroomId, academicYearId: teacherExerciseAccess.academicYearId, source: 'teacher_exercise' as const }
    : await resolveAssessmentAttribution({ studentId, assignmentId: data.assignmentId })
  const session = {
    id: crypto.randomUUID(),
    studentId,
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
      teacherLevel: data.teacherLevel,
      teacherCategory: data.teacherCategory,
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
    status: 'active' as const,
    startedAt: now,
    deadlineAt: data.source === 'lesson_practice' ? now + LESSON_PRACTICE_DURATION_SECONDS : null,
    attemptNumber: 1,
    idempotencyKey: null,
    expiresAt: data.source === 'self_practice' ? now + 10 * 365 * 24 * 60 * 60 : now + 2 * 60 * 60,
  }
  const draft = { sessionId: session.id, answers: '{}', currentQuestionId: null, answeredCount: 0, revision: 0, updatedAt: now }
  await createAssessmentSession(session, draft)

  const view = assessmentSessionDto({ ...session, submittedAt: null, createdAt: now }, draft)
  if (!view) return { ok: false, status: 500, error: 'Không thể tạo phiên bài đánh giá.' }
  return { ok: true, session: view }
}
