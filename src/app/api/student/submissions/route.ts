import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/db/client'
import { assignments, classroomStudents, learningUsers, studentSubmissions } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { sendParentNotification } from '@/services/notification'
import { and, desc, eq } from 'drizzle-orm'
import { gradeAssessment } from '@/modules/assessment/domain/grading'
import { exerciseSourceSchema, gradedTopicSchema } from '@/modules/assessment/domain/question'
import { getAssessmentQuestions } from '@/modules/assessment/infrastructure/questionRepository'

export const runtime = 'nodejs'

const schema = z.object({
  shapeKey: z.string().min(1).max(80),
  source: exerciseSourceSchema,
  blueprint: z.enum(['standard', 'formula-discovery']).default('standard'),
  exerciseIds: z.array(z.string().min(1).max(120)).max(20).default([]),
  assignmentId: z.string().uuid().optional().nullable(),
  remediationTopic: gradedTopicSchema.optional(),
  answers: z.record(z.string().min(1).max(120), z.union([
    z.string().max(2000),
    z.record(z.string().max(160), z.string().max(160)),
  ])).refine((answers) => JSON.stringify(answers).length <= 30_000, 'Payload quá lớn.'),
  selfAssessment: z.string().max(120).optional().nullable(),
})

export async function POST(request: Request) {
  if (!db) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('student')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ học sinh mới nộp kết quả học tập.' }, { status: auth.status })

  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Kết quả không hợp lệ.' }, { status: 400 })
  const data = parsed.data
  if (data.assignmentId) {
    const [assigned] = await db
      .select({ id: assignments.id, shapeKey: assignments.shapeKey })
      .from(assignments)
      .innerJoin(classroomStudents, eq(assignments.classroomId, classroomStudents.classroomId))
      .where(and(
        eq(assignments.id, data.assignmentId),
        eq(classroomStudents.studentId, auth.session.id),
        eq(assignments.status, 'published'),
      ))
      .limit(1)
    if (!assigned || assigned.shapeKey !== data.shapeKey) {
      return NextResponse.json({ error: 'Bài giao không thuộc tài khoản học sinh này.' }, { status: 403 })
    }
  }
  const questions = await getAssessmentQuestions({
    source: data.source,
    shapeKey: data.shapeKey,
    exerciseIds: data.exerciseIds,
    blueprint: data.blueprint,
  })
  if (questions.length === 0) {
    return NextResponse.json({ error: 'Không tìm thấy bộ câu hỏi để chấm.' }, { status: 422 })
  }
  const lessonQuestionCount = data.blueprint === 'formula-discovery' ? 3 : 4
  const expectedCount = data.source === 'lesson_practice'
    ? lessonQuestionCount + data.exerciseIds.length
    : data.exerciseIds.length
  if (questions.length !== expectedCount) {
    return NextResponse.json({ error: 'Danh sách bài tập không hợp lệ hoặc đã thay đổi.' }, { status: 422 })
  }

  const result = gradeAssessment(questions, data.answers)

  // Get remediationAttempts count if this is a remediation submission
  let remediationAttempts = 0
  if (data.source === 'remediation') {
    const previousAttempts = await db
      .select({ remediationAttempts: studentSubmissions.remediationAttempts })
      .from(studentSubmissions)
      .where(and(
        eq(studentSubmissions.studentId, auth.session.id),
        eq(studentSubmissions.shapeKey, data.shapeKey),
        eq(studentSubmissions.source, 'remediation'),
      ))
      .orderBy(desc(studentSubmissions.createdAt))
      .limit(1)
    remediationAttempts = (previousAttempts[0]?.remediationAttempts || 0) + 1
  }

  // Insert submission record
  const submissionId = crypto.randomUUID()
  await db.insert(studentSubmissions).values({
    id: submissionId,
    studentId: auth.session.id,
    shapeKey: data.shapeKey,
    source: data.source,
    exerciseId: data.exerciseIds.length === 1 ? data.exerciseIds[0] : null,
    assignmentId: data.assignmentId || null,
    score: result.score,
    total: result.total,
    weakTopics: JSON.stringify(result.weakTopics),
    answers: JSON.stringify(data.answers),
    selfAssessment: data.selfAssessment || null,
    remediationAttempts,
    parentNotified: 0, // Will be updated if notification sent
  })

  // Send parent notification for lesson_practice submissions (not remediation)
  if (data.source === 'lesson_practice') {
    try {
      // Fetch student user data with parent contact info
      const [student] = await db
        .select()
        .from(learningUsers)
        .where(eq(learningUsers.id, auth.session.id))
        .limit(1)

      if (student && (student.parentEmail || student.phoneNumber)) {
        const scorePercent = result.total > 0 ? Math.round((result.score / result.total) * 100) : 0
        
        const notificationResult = await sendParentNotification({
          studentName: student.name,
          studentEmail: student.email,
          score: result.score,
          total: result.total,
          scorePercent,
          weakTopics: result.weakTopics,
          shapeKey: data.shapeKey,
          parentEmail: student.parentEmail,
          phoneNumber: student.phoneNumber,
        })

        // Update parentNotified flag if successful
        if (notificationResult.success) {
          await db
            .update(studentSubmissions)
            .set({ parentNotified: 1 })
            .where(eq(studentSubmissions.id, submissionId))
        }
      }
    } catch (error) {
      console.error('[Notification] Error sending parent notification:', error)
      // Don't fail the submission if notification fails
    }
  }

  return NextResponse.json({ ok: true, submissionId, result })
}
