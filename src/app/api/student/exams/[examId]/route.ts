import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db, isDbConfigured } from '@/db/client'
import {
  assessmentDefinitions,
  assessmentDefinitionVersions,
  assessmentSessions,
  classroomExams,
  classrooms,
  studentSubmissions,
} from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { parseClassroomExamShapeKeys } from '@/modules/assessment/domain/exam'
import { gradeAssessment } from '@/modules/assessment/domain/grading'
import { toPublicQuestions } from '@/modules/assessment/domain/publicQuestion'
import { parseAssessmentSnapshot } from '@/modules/assessment/domain/session'

export const runtime = 'nodejs'

function parseAnswers(value: string) {
  try {
    const parsed = JSON.parse(value) as unknown
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed as Record<string, string>
      : {}
  } catch {
    return {}
  }
}

export async function GET(_request: Request, context: { params: Promise<{ examId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới xem kết quả bài kiểm tra.' }, { status: auth.status })
  const { examId } = await context.params
  const [submission] = await db.select({
    id: studentSubmissions.id,
    score: studentSubmissions.score,
    total: studentSubmissions.total,
    answers: studentSubmissions.answers,
    resultReleaseState: studentSubmissions.resultReleaseState,
    submittedAt: studentSubmissions.createdAt,
    sessionId: studentSubmissions.assessmentSessionId,
    title: assessmentDefinitions.title,
    instructions: assessmentDefinitions.instructions,
    classroomName: classrooms.name,
    shapeKey: assessmentDefinitionVersions.shapeKey,
    shapeKeys: assessmentDefinitionVersions.shapeKeys,
    difficulty: assessmentDefinitionVersions.difficulty,
  }).from(studentSubmissions)
    .innerJoin(classroomExams, eq(classroomExams.id, studentSubmissions.classroomExamId))
    .innerJoin(classrooms, eq(classrooms.id, classroomExams.classroomId))
    .innerJoin(assessmentDefinitionVersions, eq(assessmentDefinitionVersions.id, classroomExams.definitionVersionId))
    .innerJoin(assessmentDefinitions, eq(assessmentDefinitions.id, assessmentDefinitionVersions.definitionId))
    .where(and(
      eq(studentSubmissions.classroomExamId, examId),
      eq(studentSubmissions.studentId, auth.session.id),
    )).limit(1)
  if (!submission) return NextResponse.json({ error: 'Chưa tìm thấy bài làm của em.' }, { status: 404 })
  if (submission.resultReleaseState === 'hidden') {
    return NextResponse.json({ error: 'Giáo viên chưa công bố kết quả.' }, { status: 409 })
  }
  if (submission.resultReleaseState === 'score_only' || !submission.sessionId) {
    return NextResponse.json({
      exam: { id: examId, title: submission.title, instructions: submission.instructions, classroomName: submission.classroomName, shapeKey: submission.shapeKey, shapeKeys: parseClassroomExamShapeKeys(submission.shapeKeys, submission.shapeKey), difficulty: submission.difficulty },
      submission: { id: submission.id, score: submission.score, total: submission.total, submittedAt: submission.submittedAt },
      detailLevel: 'score_only',
    })
  }
  const [session] = await db.select({ questionSnapshot: assessmentSessions.questionSnapshot })
    .from(assessmentSessions).where(eq(assessmentSessions.id, submission.sessionId)).limit(1)
  const snapshot = session ? parseAssessmentSnapshot(session.questionSnapshot) : null
  if (!snapshot) return NextResponse.json({ error: 'Dữ liệu bài kiểm tra không còn hợp lệ.' }, { status: 500 })
  const answers = parseAnswers(submission.answers)
  const result = gradeAssessment(snapshot.questions, answers)
  return NextResponse.json({
    exam: { id: examId, title: submission.title, instructions: submission.instructions, classroomName: submission.classroomName, shapeKey: submission.shapeKey, shapeKeys: parseClassroomExamShapeKeys(submission.shapeKeys, submission.shapeKey), difficulty: submission.difficulty },
    submission: { id: submission.id, score: submission.score, total: submission.total, submittedAt: submission.submittedAt, answers },
    detailLevel: 'full_review',
    questions: toPublicQuestions(snapshot.questions),
    feedback: result.feedback,
  })
}
