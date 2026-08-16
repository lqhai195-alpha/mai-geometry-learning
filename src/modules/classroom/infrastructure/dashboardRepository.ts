import { and, desc, eq, inArray } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import {
  assignments,
  classroomStudents,
  classrooms,
  learningUsers,
  studentProfiles,
  studentSubmissions,
  teacherProfiles,
} from '@/db/schema'
import type { LearningSession } from '@/lib/learningAuth'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'
import { vietnamMobileContact } from '@/lib/vietnamPhone'
import { averageStudentScores } from '@/modules/assessment/domain/practiceMetrics'
import { getStudentPracticeSummaries } from '@/modules/assessment/infrastructure/practiceMetricsRepository'
import { findLatestLessonProgress, toLessonProgressDto } from '@/modules/learning/infrastructure/progressRepository'
import type { LearningDashboardData } from '../domain/models'

function score10Label(value: number | null): string {
  if (value === null) return '—'
  return `${value.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/10`
}

function score10ToPercent(value: number | null): number | null {
  return value === null ? null : Math.round(value * 10)
}

export async function getAdminDashboard(session: LearningSession): Promise<LearningDashboardData> {
  if (!isDbConfigured()) throw new Error('Database chưa cấu hình.')

  const [teachers, students] = await Promise.all([
    db.select({ id: learningUsers.id }).from(learningUsers)
      .where(and(eq(learningUsers.role, 'teacher'), eq(learningUsers.status, 'active'))),
    db.select({ id: learningUsers.id }).from(learningUsers)
      .where(and(eq(learningUsers.role, 'student'), eq(learningUsers.status, 'active'))),
  ])
  const summaries = await getStudentPracticeSummaries(students.map((student) => student.id))
  const averageScore10 = averageStudentScores(summaries.values())

  return {
    role: 'admin',
    name: session.name,
    stats: [
      { label: 'Giáo viên', value: String(teachers.length), note: 'Tài khoản đang hoạt động' },
      { label: 'Học sinh', value: String(students.length), note: 'Toàn bộ hệ thống' },
      { label: 'Điểm luyện tập trung bình', value: score10Label(averageScore10), note: 'Lần làm gần nhất của mỗi đề' },
    ],
    classrooms: [],
    assignments: [],
    submissions: [],
    resume: null,
  }
}

export async function getTeacherDashboard(session: LearningSession): Promise<LearningDashboardData> {
  if (!isDbConfigured()) throw new Error('Database chưa cấu hình.')

  const [ownedClassrooms, managedStudents] = await Promise.all([
    db.select({ id: classrooms.id, name: classrooms.name })
      .from(classrooms)
      .where(and(eq(classrooms.teacherId, session.id), eq(classrooms.status, 'active'))),
    db.select({ id: learningUsers.id })
      .from(studentProfiles)
      .innerJoin(learningUsers, eq(learningUsers.id, studentProfiles.userId))
      .where(and(
        eq(studentProfiles.teacherId, session.id),
        eq(learningUsers.role, 'student'),
        eq(learningUsers.status, 'active'),
      )),
  ])

  const classroomIds = ownedClassrooms.map((classroom) => classroom.id)
  const [memberships, assignmentRows] = classroomIds.length > 0
    ? await Promise.all([
        db.select({ classroomId: classroomStudents.classroomId, studentId: classroomStudents.studentId })
          .from(classroomStudents).where(inArray(classroomStudents.classroomId, classroomIds)),
        db.select().from(assignments)
          .where(and(inArray(assignments.classroomId, classroomIds), eq(assignments.status, 'published')))
          .orderBy(desc(assignments.createdAt)),
      ])
    : [[], []]

  const studentIds = managedStudents.map((student) => student.id)
  const managedStudentIds = new Set(studentIds)
  const [practiceSummaries, submissionRows] = await Promise.all([
    getStudentPracticeSummaries(studentIds),
    studentIds.length > 0
      ? db.select({
          id: studentSubmissions.id,
          studentId: studentSubmissions.studentId,
          studentName: learningUsers.name,
          shapeKey: studentSubmissions.shapeKey,
          score: studentSubmissions.score,
          total: studentSubmissions.total,
          createdAt: studentSubmissions.createdAt,
        }).from(studentSubmissions)
          .leftJoin(learningUsers, eq(studentSubmissions.studentId, learningUsers.id))
          .where(inArray(studentSubmissions.studentId, studentIds))
          .orderBy(desc(studentSubmissions.createdAt)).limit(12)
      : Promise.resolve([]),
  ])
  const averageScore10 = averageStudentScores(practiceSummaries.values())

  const classroomItems = ownedClassrooms.map((classroom) => {
    const classStudentIds = memberships
      .filter((membership) => membership.classroomId === classroom.id)
      .map((membership) => membership.studentId)
      .filter((studentId) => managedStudentIds.has(studentId))
    const classAverage = averageStudentScores(
      classStudentIds.flatMap((studentId) => {
        const summary = practiceSummaries.get(studentId)
        return summary ? [summary] : []
      }),
    )
    return {
      id: classroom.id,
      name: classroom.name,
      studentCount: new Set(classStudentIds).size,
      assignmentCount: assignmentRows.filter((assignment) => assignment.classroomId === classroom.id).length,
      averagePercent: score10ToPercent(classAverage),
    }
  })

  return {
    role: 'teacher',
    name: session.name,
    stats: [
      { label: 'Học sinh đang quản lý', value: String(studentIds.length), note: 'Đăng ký bằng mã giáo viên' },
      { label: 'Điểm luyện tập trung bình', value: score10Label(averageScore10), note: 'Lần làm gần nhất của mỗi đề' },
    ],
    classrooms: classroomItems,
    assignments: assignmentRows.map((assignment) => ({
      id: assignment.id,
      classroomId: assignment.classroomId,
      classroomName: ownedClassrooms.find((item) => item.id === assignment.classroomId)?.name ?? 'Lớp học',
      title: assignment.title,
      shapeKey: assignment.shapeKey,
      instructions: assignment.instructions,
      dueAt: assignment.dueAt,
      status: assignment.status,
      completed: false,
    })),
    submissions: submissionRows.map(({ studentId: _studentId, ...row }) => row),
    resume: null,
  }
}

export async function getStudentDashboard(session: LearningSession): Promise<LearningDashboardData> {
  if (!isDbConfigured()) throw new Error('Database chưa cấu hình.')

  const memberships = await db.select({
    classroomId: classroomStudents.classroomId,
    classroomName: classrooms.name,
  }).from(classroomStudents)
    .innerJoin(classrooms, eq(classroomStudents.classroomId, classrooms.id))
    .where(and(eq(classroomStudents.studentId, session.id), eq(classrooms.status, 'active')))
  const classroomIds = memberships.map((membership) => membership.classroomId)

  const [assignmentRows, submissionRows, completedAssignments, latestProgress, teacherRows, practiceSummaries] = await Promise.all([
    classroomIds.length > 0
      ? db.select().from(assignments)
          .where(and(inArray(assignments.classroomId, classroomIds), eq(assignments.status, 'published')))
          .orderBy(desc(assignments.createdAt))
      : Promise.resolve([]),
    db.select().from(studentSubmissions)
      .where(eq(studentSubmissions.studentId, session.id))
      .orderBy(desc(studentSubmissions.createdAt)).limit(12),
    db.selectDistinct({ assignmentId: studentSubmissions.assignmentId })
      .from(studentSubmissions)
      .where(eq(studentSubmissions.studentId, session.id)),
    findLatestLessonProgress(session.id),
    db.select({
      name: learningUsers.name,
      phoneNumber: learningUsers.phoneNumber,
      teacherTitle: teacherProfiles.teacherTitle,
    }).from(studentProfiles)
      .innerJoin(learningUsers, eq(learningUsers.id, studentProfiles.teacherId))
      .leftJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
      .where(and(
        eq(studentProfiles.userId, session.id),
        eq(learningUsers.role, 'teacher'),
        eq(learningUsers.status, 'active'),
      ))
      .limit(1),
    getStudentPracticeSummaries([session.id]),
  ])

  const completedAssignmentIds = new Set(completedAssignments.map((row) => row.assignmentId).filter(Boolean))
  const practice = practiceSummaries.get(session.id)
  const teacher = teacherRows[0]
  const teacherName = teacher
    ? formatTeacherName(teacher.name, isTeacherTitle(teacher.teacherTitle) ? teacher.teacherTitle : null)
    : 'Chưa có giáo viên'
  const teacherContact = teacher
    ? { name: teacherName, ...vietnamMobileContact(teacher.phoneNumber) }
    : null
  const resume = latestProgress ? toLessonProgressDto(latestProgress) : null

  return {
    role: 'student',
    name: session.name,
    stats: [
      { label: 'Giáo viên phụ trách', value: teacherName, note: 'Theo mã dùng khi đăng ký' },
      { label: 'Đề đã hoàn thành', value: String(practice?.completedQuizCount ?? 0), note: 'Không tính trùng các lần làm lại' },
      { label: 'Điểm trung bình', value: score10Label(practice?.averageScore10 ?? null), note: 'Lần làm gần nhất của mỗi đề' },
    ],
    teacherContact,
    classrooms: memberships.map((membership) => ({
      id: membership.classroomId,
      name: membership.classroomName,
      studentCount: 0,
      assignmentCount: assignmentRows.filter((row) => row.classroomId === membership.classroomId).length,
      averagePercent: score10ToPercent(practice?.averageScore10 ?? null),
    })),
    assignments: assignmentRows.map((assignment) => ({
      id: assignment.id,
      classroomId: assignment.classroomId,
      classroomName: memberships.find((item) => item.classroomId === assignment.classroomId)?.classroomName ?? 'Lớp học',
      title: assignment.title,
      shapeKey: assignment.shapeKey,
      instructions: assignment.instructions,
      dueAt: assignment.dueAt,
      status: assignment.status,
      completed: completedAssignmentIds.has(assignment.id),
    })),
    submissions: submissionRows.map((row) => ({
      id: row.id,
      shapeKey: row.shapeKey,
      score: row.score,
      total: row.total,
      createdAt: row.createdAt,
    })),
    resume: resume ? {
      lessonKey: resume.lessonKey,
      assignmentId: resume.assignmentId,
      currentStepId: resume.currentStepId,
      percent: resume.percent,
      href: resume.resumeHref,
    } : null,
  }
}
