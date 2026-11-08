import { and, eq, gt, or } from 'drizzle-orm'
import { db } from '@/db/client'
import {
  academicYears, assessmentDefinitions, assessmentDefinitionVersions, assessmentSessions,
  assignments, classroomExamParticipants, classroomExams, classroomReportingSnapshots,
  classroomTeacherAssignments, classrooms, learningActivityEvents, practicalComments,
  practicalModerationEvents, practicalSubmissions, realWorldProblemComments,
  realWorldProblemSubmissions, realWorldProblems, studentLessonProgress, studentProfiles,
  studentSubmissions, teacherExercises, teacherInvites,
} from '@/db/schema'
import type { ManagementExecutor } from '@/modules/management/infrastructure/managementV2Repository'

export type DeletionReview = { canDelete: boolean; blockers: string[] }

async function collectBlockers(checks: Array<[string, Promise<unknown[]>]>): Promise<DeletionReview> {
  const results = await Promise.all(checks.map(async ([label, query]) => ({ label, rows: await query })))
  const blockers = results.filter((result) => result.rows.length > 0).map((result) => result.label)
  return { canDelete: blockers.length === 0, blockers }
}

export function reviewUnusedStudent(studentId: string, executor: ManagementExecutor = db): Promise<DeletionReview> {
  return collectBlockers([
    ['tiến độ bài học', executor.select({ id: studentLessonProgress.id }).from(studentLessonProgress).where(eq(studentLessonProgress.studentId, studentId)).limit(1)],
    ['lượt làm bài', executor.select({ id: assessmentSessions.id }).from(assessmentSessions).where(eq(assessmentSessions.studentId, studentId)).limit(1)],
    ['kết quả luyện tập hoặc kiểm tra', executor.select({ id: studentSubmissions.id }).from(studentSubmissions).where(eq(studentSubmissions.studentId, studentId)).limit(1)],
    ['hoạt động học tập', executor.select({ id: learningActivityEvents.id }).from(learningActivityEvents).where(eq(learningActivityEvents.studentId, studentId)).limit(1)],
    ['danh sách dự thi', executor.select({ id: classroomExamParticipants.id }).from(classroomExamParticipants).where(eq(classroomExamParticipants.studentId, studentId)).limit(1)],
    ['sản phẩm thực hành', executor.select({ id: practicalSubmissions.id }).from(practicalSubmissions).where(eq(practicalSubmissions.studentId, studentId)).limit(1)],
    ['bài làm thực tế', executor.select({ id: realWorldProblemSubmissions.id }).from(realWorldProblemSubmissions).where(eq(realWorldProblemSubmissions.studentId, studentId)).limit(1)],
    ['nhận xét đã gửi', executor.select({ id: practicalComments.id }).from(practicalComments).where(eq(practicalComments.authorId, studentId)).limit(1)],
    ['nhận xét bài thực tế', executor.select({ id: realWorldProblemComments.id }).from(realWorldProblemComments).where(eq(realWorldProblemComments.authorId, studentId)).limit(1)],
  ])
}

export function reviewUnusedTeacher(teacherId: string, executor: ManagementExecutor = db): Promise<DeletionReview> {
  return collectBlockers([
    ['học sinh đang phụ trách', executor.select({ id: studentProfiles.userId }).from(studentProfiles).where(eq(studentProfiles.teacherId, teacherId)).limit(1)],
    ['lớp học từng phụ trách hoặc tạo', executor.select({ id: classrooms.id }).from(classrooms).where(or(eq(classrooms.teacherId, teacherId), eq(classrooms.currentTeacherId, teacherId), eq(classrooms.createdBy, teacherId))).limit(1)],
    ['lịch sử bàn giao lớp', executor.select({ id: classroomTeacherAssignments.id }).from(classroomTeacherAssignments).where(or(eq(classroomTeacherAssignments.teacherId, teacherId), eq(classroomTeacherAssignments.changedBy, teacherId))).limit(1)],
    ['bài học đã giao', executor.select({ id: assignments.id }).from(assignments).where(or(eq(assignments.teacherId, teacherId), eq(assignments.createdBy, teacherId))).limit(1)],
    ['đề và bài kiểm tra đã tạo', executor.select({ id: assessmentDefinitions.id }).from(assessmentDefinitions).where(or(eq(assessmentDefinitions.ownerTeacherId, teacherId), eq(assessmentDefinitions.createdBy, teacherId))).limit(1)],
    ['phiên bản đề đã xuất bản', executor.select({ id: assessmentDefinitionVersions.id }).from(assessmentDefinitionVersions).where(eq(assessmentDefinitionVersions.publishedBy, teacherId)).limit(1)],
    ['lịch kiểm tra đã tạo', executor.select({ id: classroomExams.id }).from(classroomExams).where(eq(classroomExams.createdBy, teacherId)).limit(1)],
    ['câu hỏi đã tạo', executor.select({ id: teacherExercises.id }).from(teacherExercises).where(eq(teacherExercises.teacherId, teacherId)).limit(1)],
    ['bài toán thực tế đã tạo', executor.select({ id: realWorldProblems.id }).from(realWorldProblems).where(eq(realWorldProblems.teacherId, teacherId)).limit(1)],
    ['nhận xét đã gửi', executor.select({ id: practicalComments.id }).from(practicalComments).where(eq(practicalComments.authorId, teacherId)).limit(1)],
    ['nhận xét bài thực tế', executor.select({ id: realWorldProblemComments.id }).from(realWorldProblemComments).where(eq(realWorldProblemComments.authorId, teacherId)).limit(1)],
    ['năm học đã tạo', executor.select({ id: academicYears.id }).from(academicYears).where(eq(academicYears.createdBy, teacherId)).limit(1)],
    ['dữ liệu học có ghi nhận giáo viên', executor.select({ id: learningActivityEvents.id }).from(learningActivityEvents).where(eq(learningActivityEvents.teacherIdAtEvent, teacherId)).limit(1)],
    ['lượt làm có ghi nhận giáo viên', executor.select({ id: assessmentSessions.id }).from(assessmentSessions).where(eq(assessmentSessions.teacherIdAtStart, teacherId)).limit(1)],
    ['kết quả có ghi nhận giáo viên', executor.select({ id: studentSubmissions.id }).from(studentSubmissions).where(eq(studentSubmissions.teacherIdAtSubmission, teacherId)).limit(1)],
    ['sản phẩm có ghi nhận giáo viên', executor.select({ id: practicalSubmissions.id }).from(practicalSubmissions).where(eq(practicalSubmissions.teacherIdAtSubmission, teacherId)).limit(1)],
    ['báo cáo lớp đã chốt', executor.select({ id: classroomReportingSnapshots.id }).from(classroomReportingSnapshots).where(eq(classroomReportingSnapshots.teacherIdAtClose, teacherId)).limit(1)],
    ['mã mời đã được sử dụng', executor.select({ id: teacherInvites.id }).from(teacherInvites).where(and(eq(teacherInvites.teacherId, teacherId), gt(teacherInvites.useCount, 0))).limit(1)],
    ['hoạt động xử lý sản phẩm', executor.select({ id: practicalModerationEvents.id }).from(practicalModerationEvents).where(eq(practicalModerationEvents.actorId, teacherId)).limit(1)],
  ])
}
