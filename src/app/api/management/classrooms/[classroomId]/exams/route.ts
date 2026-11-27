import { NextResponse } from 'next/server'
import { and, desc, eq, sql } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import {
  adminAuditEvents,
  assessmentDefinitions,
  assessmentDefinitionVersions,
  classroomExamParticipants,
  classroomExams,
  classrooms,
  studentSubmissions,
} from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { createClassroomExamSchema, parseClassroomExamShapeKeys } from '@/modules/assessment/domain/exam'
import { validateClassroomExamContents } from '@/modules/assessment/domain/examSelection'
import { parseAssessmentSnapshot } from '@/modules/assessment/domain/session'
import { findManagedClassroom, freezeExamRoster, reconcileClassroomExam, sha256 } from '@/modules/assessment/infrastructure/examRepository'
import { finalizeExpiredExamSessions } from '@/modules/assessment/infrastructure/examSubmission'
import { verifyExamPreviewToken } from '@/modules/assessment/infrastructure/examPreview'
import { publishedQuestionCapacity } from '@/modules/assessment/infrastructure/questionBankRepository'
import { listPersonalExamQuestions, personalExamQuestion } from '@/modules/assessment/infrastructure/personalExamQuestions'
import { CORE_LESSON_KEYS } from '@/modules/curriculum/domain/lesson'
import { legacyCurriculumAdapter } from '@/modules/curriculum/infrastructure/legacyCurriculumAdapter'
import { ManagementApplicationError } from '@/modules/management/application/errors'

export const runtime = 'nodejs'

async function authorize(classroomId: string) {
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) return { error: NextResponse.json({ error: 'Tài khoản không có quyền quản lý bài kiểm tra.' }, { status: auth.ok ? 403 : auth.status }) }
  const classroom = await findManagedClassroom(auth.session, classroomId)
  if (!classroom) return { error: NextResponse.json({ error: 'Không tìm thấy lớp thuộc phạm vi quản lý.' }, { status: 404 }) }
  return { auth, classroom }
}

export async function GET(_request: Request, context: { params: Promise<{ classroomId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const { classroomId } = await context.params
  const access = await authorize(classroomId)
  if ('error' in access) return access.error
  const now = Math.floor(Date.now() / 1000)
  const rows = await db.select({
    id: classroomExams.id,
    classroomId: classroomExams.classroomId,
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
    .innerJoin(assessmentDefinitionVersions, eq(assessmentDefinitionVersions.id, classroomExams.definitionVersionId))
    .innerJoin(assessmentDefinitions, eq(assessmentDefinitions.id, assessmentDefinitionVersions.definitionId))
    .where(eq(classroomExams.classroomId, classroomId))
    .orderBy(desc(classroomExams.openAt))

  const exams = await Promise.all(rows.map(async (row) => {
    const effectiveStatus = await reconcileClassroomExam(row, now)
    await finalizeExpiredExamSessions({ now, classroomExamId: row.id })
    const [participantCount, submissionStats] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(classroomExamParticipants)
        .where(and(eq(classroomExamParticipants.classroomExamId, row.id), eq(classroomExamParticipants.status, 'eligible'))),
      db.select({ count: sql<number>`count(*)`, average: sql<number | null>`avg(${studentSubmissions.score} * 10.0 / ${studentSubmissions.total})` })
        .from(studentSubmissions).where(eq(studentSubmissions.classroomExamId, row.id)),
    ])
    return {
      ...row,
      shapeKeys: parseClassroomExamShapeKeys(row.shapeKeys, row.shapeKey),
      status: effectiveStatus,
      participantCount: participantCount[0]?.count ?? 0,
      submissionCount: submissionStats[0]?.count ?? 0,
      averageScore10: submissionStats[0]?.average === null || submissionStats[0]?.average === undefined
        ? null
        : Math.round(submissionStats[0].average * 10) / 10,
    }
  }))
  const questionCatalog = (await Promise.all(CORE_LESSON_KEYS.map(async (shapeKey) => {
    const lesson = legacyCurriculumAdapter.getCoreLesson(shapeKey)
    const gradeLevel = lesson?.band === 'grade-7' ? 7 : lesson?.band === 'grade-8' ? 8 : lesson?.band === 'grade-9' ? 9 : null
    if (gradeLevel !== access.classroom.gradeLevel) return null
    return { shapeKey, ...await publishedQuestionCapacity([shapeKey]) }
  }))).filter((item): item is NonNullable<typeof item> => Boolean(item))
  const personalQuestions = (await listPersonalExamQuestions(
    access.classroom.currentTeacherId ?? access.classroom.teacherId,
    questionCatalog.map((item) => item.shapeKey),
  )).filter((row) => personalExamQuestion(row)).map((row) => ({ id: row.id, shapeKey: row.shapeKey, prompt: row.prompt }))
  return NextResponse.json({ classroom: { id: access.classroom.id, name: access.classroom.name, gradeLevel: access.classroom.gradeLevel }, exams, questionCatalog, personalQuestions })
}

export async function POST(request: Request, context: { params: Promise<{ classroomId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const { classroomId } = await context.params
  const access = await authorize(classroomId)
  if ('error' in access) return access.error
  if (access.classroom.status !== 'active') return NextResponse.json({ error: 'Chỉ lớp đang hoạt động mới tạo được bài kiểm tra.' }, { status: 409 })
  const body = await request.json().catch(() => null)
  const parsed = createClassroomExamSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Thông tin bài kiểm tra không hợp lệ.' }, { status: 400 })
  const contents = validateClassroomExamContents(parsed.data, access.classroom.gradeLevel)
  if ('error' in contents) return NextResponse.json({ error: contents.error }, { status: contents.status })
  const { shapeKeys, expectedGrade } = contents
  const token = typeof body?.previewToken === 'string' ? body.previewToken : ''
  const snapshot = verifyExamPreviewToken(token, { creatorId: access.auth.session.id, classroomId, config: parsed.data })
  const questions = snapshot ? parseAssessmentSnapshot(snapshot)?.questions : null
  if (!snapshot || !questions) return NextResponse.json({ error: 'Bản xem trước đã hết hạn hoặc cấu hình đã đổi. Vui lòng xem trước đề lại.' }, { status: 409 })

  const now = Math.floor(Date.now() / 1000)
  const definitionId = crypto.randomUUID()
  const versionId = crypto.randomUUID()
  const examId = crypto.randomUUID()
  const checksum = await sha256(snapshot)
  const ownerTeacherId = access.classroom.currentTeacherId ?? access.classroom.teacherId
  try {
    await db.transaction(async (tx) => {
      const [currentClassroom] = await tx.select({ status: classrooms.status }).from(classrooms)
        .where(eq(classrooms.id, classroomId)).limit(1)
      if (currentClassroom?.status !== 'active') {
        throw new ManagementApplicationError('CLASSROOM_UNAVAILABLE', 409, 'Lớp đã kết thúc nên không thể tạo bài kiểm tra.')
      }
      await tx.insert(assessmentDefinitions).values({
        id: definitionId,
        ownerTeacherId,
        createdBy: access.auth.session.id,
        title: parsed.data.title,
        instructions: parsed.data.instructions || null,
        gradeLevel: expectedGrade,
        status: 'published',
        currentVersionId: versionId,
        createdAt: now,
        updatedAt: now,
      })
      await tx.insert(assessmentDefinitionVersions).values({
        id: versionId,
        definitionId,
        version: 1,
        blueprintVersion: 'classroom-exam-taxonomy-preview-v3',
        shapeKey: shapeKeys[0]!,
        shapeKeys: JSON.stringify(shapeKeys),
        difficulty: 'medium', // Required legacy column; selection now follows type and form.
        questionSnapshot: snapshot,
        questionCount: questions.length,
        checksum,
        publishedBy: access.auth.session.id,
        publishedAt: now,
      })
      await tx.insert(classroomExams).values({
        id: examId,
        classroomId,
        definitionVersionId: versionId,
        createdBy: access.auth.session.id,
        openAt: parsed.data.openAt,
        closeAt: parsed.data.closeAt,
        durationSeconds: parsed.data.durationMinutes * 60,
        attemptLimit: 1,
        resultReleaseMode: 'manual_after_close',
        resultDetailLevel: parsed.data.resultDetailLevel,
        deliveryMode: 'same_set',
        status: parsed.data.openAt <= now ? 'open' : 'scheduled',
        createdAt: now,
        updatedAt: now,
      })
      await tx.insert(adminAuditEvents).values({
        id: crypto.randomUUID(),
        actorId: access.auth.session.id,
        resourceType: 'classroom_exam',
        resourceId: examId,
        action: 'classroom_exam_published',
        metadata: JSON.stringify({ classroomId, shapeKeys, questionCount: questions.length, teacherLevel: parsed.data.teacherLevel ?? null, teacherCategory: parsed.data.teacherCategory ?? null, openAt: parsed.data.openAt, closeAt: parsed.data.closeAt, durationMinutes: parsed.data.durationMinutes }),
      })
    })
  } catch (error) {
    if (error instanceof ManagementApplicationError) return NextResponse.json({ error: error.message }, { status: error.status })
    throw error
  }
  if (parsed.data.openAt <= now) await freezeExamRoster(examId, classroomId, now)
  return NextResponse.json({ exam: { id: examId, title: parsed.data.title, shapeKeys, questionCount: questions.length, status: parsed.data.openAt <= now ? 'open' : 'scheduled' } }, { status: 201 })
}
