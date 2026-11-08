import { and, eq, gt, inArray } from 'drizzle-orm'
import {
  assignments, classroomExams, classroomMemberships, classroomReportingSnapshots,
  classrooms, studentLessonProgress, studentSubmissions,
} from '@/db/schema'
import { summarizeLatestPracticeAttempts } from '@/modules/assessment/domain/practiceMetrics'
import { ManagementApplicationError } from '../application/errors'
import type { ManagementExecutor } from './managementV2Repository'

export async function assertClassroomCanClose(executor: ManagementExecutor, classroomId: string, now: number) {
  const [pendingExam] = await executor.select({ id: classroomExams.id }).from(classroomExams)
    .where(and(
      eq(classroomExams.classroomId, classroomId),
      inArray(classroomExams.status, ['scheduled', 'open']),
      gt(classroomExams.closeAt, now),
    )).limit(1)
  if (pendingExam) {
    throw new ManagementApplicationError('CLASSROOM_EXAM_PENDING', 409, 'Lớp còn bài kiểm tra chưa kết thúc. Hãy đợi hết giờ hoặc xử lý bài kiểm tra trước khi đóng lớp.')
  }
}

export async function snapshotClassroomAtClose(executor: ManagementExecutor, classroomId: string, now: number) {
  const [classroom] = await executor.select().from(classrooms).where(eq(classrooms.id, classroomId)).limit(1)
  if (!classroom?.academicYearId || !(classroom.currentTeacherId ?? classroom.teacherId)) {
    throw new ManagementApplicationError('CLASSROOM_UNAVAILABLE', 409, 'Lớp thiếu năm học hoặc giáo viên phụ trách.')
  }
  const members = await executor.select({ studentId: classroomMemberships.studentId })
    .from(classroomMemberships)
    .where(and(eq(classroomMemberships.classroomId, classroomId), eq(classroomMemberships.status, 'active')))
  const submissions = await executor.select({
    id: studentSubmissions.id, studentId: studentSubmissions.studentId,
    shapeKey: studentSubmissions.shapeKey, source: studentSubmissions.source,
    assessmentUnitKey: studentSubmissions.assessmentUnitKey,
    exerciseId: studentSubmissions.exerciseId, assignmentId: studentSubmissions.assignmentId,
    score: studentSubmissions.score, total: studentSubmissions.total,
    createdAt: studentSubmissions.createdAt,
  }).from(studentSubmissions).where(eq(studentSubmissions.classroomIdAtSubmission, classroomId))
  const averages = [...summarizeLatestPracticeAttempts(submissions).values()]
    .flatMap((summary) => summary.averageScore10 === null ? [] : [summary.averageScore10])
  const progressRows = await executor.select({
    studentId: studentLessonProgress.studentId,
    assignmentId: studentLessonProgress.assignmentId,
    percent: studentLessonProgress.percent,
    status: studentLessonProgress.status,
  }).from(studentLessonProgress)
    .innerJoin(assignments, eq(assignments.id, studentLessonProgress.assignmentId))
    .where(eq(assignments.classroomId, classroomId))
  const latestProgress = new Map<string, (typeof progressRows)[number]>()
  for (const row of progressRows) {
    const key = `${row.studentId}:${row.assignmentId}`
    const previous = latestProgress.get(key)
    if (!previous || row.percent > previous.percent) latestProgress.set(key, row)
  }
  const progress = [...latestProgress.values()]
  const distribution = { low: 0, medium: 0, high: 0 }
  for (const score of averages) {
    if (score < 5) distribution.low += 1
    else if (score < 8) distribution.medium += 1
    else distribution.high += 1
  }
  await executor.insert(classroomReportingSnapshots).values({
    id: crypto.randomUUID(), classroomId, academicYearId: classroom.academicYearId,
    teacherIdAtClose: classroom.currentTeacherId ?? classroom.teacherId,
    metricVersion: 1, activeMemberCount: members.length,
    learnerWithDataCount: new Set([...submissions.map((row) => row.studentId), ...progress.map((row) => row.studentId)]).size,
    submissionCount: submissions.length, studentAverageSum: averages.reduce((sum, value) => sum + value, 0),
    studentAverageCount: averages.length, scoreDistribution: JSON.stringify(distribution),
    progressSum: progress.reduce((sum, row) => sum + row.percent, 0), progressCount: progress.length,
    completionCount: progress.filter((row) => row.status === 'completed' || row.percent >= 100).length,
    generatedAt: now,
  }).onConflictDoNothing()
}
