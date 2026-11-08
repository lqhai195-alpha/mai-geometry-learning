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
import { serializeAssessmentSnapshot } from '@/modules/assessment/domain/session'
import { findManagedClassroom, freezeExamRoster, reconcileClassroomExam, sha256 } from '@/modules/assessment/infrastructure/examRepository'
import { finalizeExpiredExamSessions } from '@/modules/assessment/infrastructure/examSubmission'
import { publishedQuestionCapacity, selectPublishedClassroomAssessment } from '@/modules/assessment/infrastructure/questionBankRepository'
import { CORE_LESSON_KEYS, isCoreLessonKey } from '@/modules/curriculum/domain/lesson'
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
  return NextResponse.json({ classroom: { id: access.classroom.id, name: access.classroom.name, gradeLevel: access.classroom.gradeLevel }, exams, questionCatalog })
}

export async function POST(request: Request, context: { params: Promise<{ classroomId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const { classroomId } = await context.params
  const access = await authorize(classroomId)
  if ('error' in access) return access.error
  if (access.classroom.status !== 'active') return NextResponse.json({ error: 'Chỉ lớp đang hoạt động mới tạo được bài kiểm tra.' }, { status: 409 })
  const parsed = createClassroomExamSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Thông tin bài kiểm tra không hợp lệ.' }, { status: 400 })
  const shapeKeys = [...new Set(parsed.data.shapeKeys)]
  if (shapeKeys.some((shapeKey) => !isCoreLessonKey(shapeKey))) return NextResponse.json({ error: 'Có nội dung không thuộc chương trình Khối 7-9.' }, { status: 400 })
  const selectedGrades = new Set(shapeKeys.map((shapeKey) => {
    const lesson = legacyCurriculumAdapter.getCoreLesson(shapeKey)
    return lesson?.band === 'grade-7' ? 7 : lesson?.band === 'grade-8' ? 8 : 9
  }))
  if (selectedGrades.size !== 1) return NextResponse.json({ error: 'Các nội dung trong một đề phải thuộc cùng một khối.' }, { status: 422 })
  const expectedGrade = [...selectedGrades][0]!
  if (access.classroom.gradeLevel && access.classroom.gradeLevel !== expectedGrade) {
    return NextResponse.json({ error: `Nội dung đã chọn thuộc Khối ${expectedGrade}, không phù hợp lớp này.` }, { status: 422 })
  }
  const capacity = await publishedQuestionCapacity(shapeKeys)
  if (parsed.data.questionCount > capacity.total) {
    return NextResponse.json({ error: `Các nội dung đã chọn hiện có tối đa ${capacity.total} câu không trùng nhau.` }, { status: 422 })
  }
  const questions = await selectPublishedClassroomAssessment({
    shapeKeys,
    questionCount: parsed.data.questionCount,
    difficulty: parsed.data.difficulty,
  })
  if (!questions) return NextResponse.json({ error: 'Chưa thể tạo đủ câu hỏi theo cấu hình đã chọn.' }, { status: 422 })

  const now = Math.floor(Date.now() / 1000)
  const definitionId = crypto.randomUUID()
  const versionId = crypto.randomUUID()
  const examId = crypto.randomUUID()
  const snapshot = serializeAssessmentSnapshot(questions)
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
        blueprintVersion: 'classroom-exam-configurable-v2',
        shapeKey: shapeKeys[0]!,
        shapeKeys: JSON.stringify(shapeKeys),
        difficulty: parsed.data.difficulty,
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
        metadata: JSON.stringify({ classroomId, shapeKeys, questionCount: questions.length, difficulty: parsed.data.difficulty, openAt: parsed.data.openAt, closeAt: parsed.data.closeAt, durationMinutes: parsed.data.durationMinutes }),
      })
    })
  } catch (error) {
    if (error instanceof ManagementApplicationError) return NextResponse.json({ error: error.message }, { status: error.status })
    throw error
  }
  if (parsed.data.openAt <= now) await freezeExamRoster(examId, classroomId, now)
  return NextResponse.json({ exam: { id: examId, title: parsed.data.title, shapeKeys, questionCount: questions.length, difficulty: parsed.data.difficulty, status: parsed.data.openAt <= now ? 'open' : 'scheduled' } }, { status: 201 })
}
