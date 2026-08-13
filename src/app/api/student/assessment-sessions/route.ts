import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { db } from '@/db/client'
import { assessmentSessions, assignments, classroomStudents } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { isCoreLessonKey } from '@/modules/curriculum/domain/lesson'
import { toPublicQuestions } from '@/modules/assessment/domain/publicQuestion'
import { assessmentSessionStartSchema, serializeAssessmentSnapshot } from '@/modules/assessment/domain/session'
import { selectQuestionsForSession } from '@/modules/assessment/infrastructure/questionRepository'

export const runtime = 'nodejs'

async function validateAssignment(studentId: string, assignmentId: string, shapeKey: string) {
  if (!db) return false
  const [assigned] = await db
    .select({ id: assignments.id, shapeKey: assignments.shapeKey })
    .from(assignments)
    .innerJoin(classroomStudents, eq(assignments.classroomId, classroomStudents.classroomId))
    .where(and(
      eq(assignments.id, assignmentId),
      eq(classroomStudents.studentId, studentId),
      eq(assignments.status, 'published'),
    ))
    .limit(1)
  return assigned?.shapeKey === shapeKey
}

export async function POST(request: Request) {
  if (!db) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới được bắt đầu bài đánh giá.' }, { status: auth.status })

  const parsed = assessmentSessionStartSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Yêu cầu bài đánh giá không hợp lệ.' }, { status: 400 })
  const data = parsed.data
  if (!isCoreLessonKey(data.shapeKey)) {
    return NextResponse.json({ error: 'Bài học không thuộc chương trình Khối 7-9.' }, { status: 400 })
  }
  if (data.source === 'remediation' && !data.remediationTopic) {
    return NextResponse.json({ error: 'Cần chọn chủ đề luyện lại.' }, { status: 400 })
  }
  if (data.assignmentId && !await validateAssignment(auth.session.id, data.assignmentId, data.shapeKey)) {
    return NextResponse.json({ error: 'Bài giao không thuộc tài khoản học sinh này.' }, { status: 403 })
  }

  const questions = await selectQuestionsForSession({
    source: data.source,
    shapeKey: data.shapeKey,
    blueprint: data.blueprint,
    remediationTopic: data.remediationTopic,
    excludeQuestionIds: data.excludeQuestionIds,
  })
  if (questions.length === 0) {
    return NextResponse.json({ error: 'Chưa có bộ câu hỏi phù hợp.' }, { status: 422 })
  }

  const now = Math.floor(Date.now() / 1000)
  const session = {
    id: crypto.randomUUID(),
    studentId: auth.session.id,
    shapeKey: data.shapeKey,
    source: data.source,
    blueprint: data.blueprint,
    assignmentId: data.assignmentId ?? null,
    questionSnapshot: serializeAssessmentSnapshot(questions),
    status: 'active',
    expiresAt: now + 2 * 60 * 60,
  }
  await db.insert(assessmentSessions).values(session)

  return NextResponse.json({
    session: {
      id: session.id,
      shapeKey: session.shapeKey,
      source: session.source,
      blueprint: session.blueprint,
      assignmentId: session.assignmentId,
      expiresAt: session.expiresAt,
      questions: toPublicQuestions(questions),
    },
  }, { status: 201 })
}
