import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import { db } from '@/db/client'
import {
  assignments,
  classroomStudents,
  classrooms,
  learningUsers,
  studentSubmissions,
} from '@/db/schema'
import type { LearningSession } from '@/lib/learningAuth'
import type { LearningDashboardData } from '../domain/models'
import { findLatestLessonProgress, toLessonProgressDto } from '@/modules/learning/infrastructure/progressRepository'

function percent(score: number, total: number): number {
  return total > 0 ? Math.round((score / total) * 100) : 0
}

export async function getTeacherDashboard(session: LearningSession): Promise<LearningDashboardData> {
  if (!db) throw new Error('Database chưa cấu hình.')

  const ownedClassrooms = await db
    .select({ id: classrooms.id, name: classrooms.name })
    .from(classrooms)
    .where(and(eq(classrooms.teacherId, session.id), eq(classrooms.status, 'active')))

  const classroomIds = ownedClassrooms.map((classroom) => classroom.id)
  if (classroomIds.length === 0) {
    return {
      role: 'teacher', name: session.name,
      stats: [
        { label: 'Lớp đang dạy', value: '0', note: 'Tạo lớp đầu tiên để bắt đầu' },
        { label: 'Học sinh', value: '0', note: 'Chưa có thành viên' },
        { label: 'Bài đã giao', value: '0', note: 'Chưa có bài tập' },
      ],
      classrooms: [], assignments: [], submissions: [], resume: null,
    }
  }

  const [memberships, assignmentRows] = await Promise.all([
    db.select({ classroomId: classroomStudents.classroomId, studentId: classroomStudents.studentId })
      .from(classroomStudents).where(inArray(classroomStudents.classroomId, classroomIds)),
    db.select().from(assignments)
      .where(and(inArray(assignments.classroomId, classroomIds), eq(assignments.status, 'published')))
      .orderBy(desc(assignments.createdAt)),
  ])
  const studentIds = Array.from(new Set(memberships.map((item) => item.studentId)))
  const submissionRows = studentIds.length > 0
    ? await db.select({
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
    : []

  const classroomItems = ownedClassrooms.map((classroom) => {
    const classStudentIds = memberships
      .filter((membership) => membership.classroomId === classroom.id)
      .map((membership) => membership.studentId)
    const relevantSubmissions = submissionRows.filter((row) => classStudentIds.includes(row.studentId))
    const averagePercent = relevantSubmissions.length > 0
      ? Math.round(relevantSubmissions.reduce((sum, row) => sum + percent(row.score, row.total), 0) / relevantSubmissions.length)
      : null
    return {
      id: classroom.id,
      name: classroom.name,
      studentCount: classStudentIds.length,
      assignmentCount: assignmentRows.filter((assignment) => assignment.classroomId === classroom.id).length,
      averagePercent,
    }
  })

  return {
    role: 'teacher',
    name: session.name,
    stats: [
      { label: 'Lớp đang dạy', value: String(ownedClassrooms.length), note: 'Phạm vi dữ liệu của tài khoản này' },
      { label: 'Học sinh', value: String(studentIds.length), note: 'Thành viên trong các lớp hoạt động' },
      { label: 'Bài đã giao', value: String(assignmentRows.length), note: 'Đang mở cho học sinh' },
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
  if (!db) throw new Error('Database chưa cấu hình.')

  const memberships = await db.select({ classroomId: classroomStudents.classroomId, classroomName: classrooms.name })
    .from(classroomStudents)
    .innerJoin(classrooms, eq(classroomStudents.classroomId, classrooms.id))
    .where(and(eq(classroomStudents.studentId, session.id), eq(classrooms.status, 'active')))
  const classroomIds = memberships.map((membership) => membership.classroomId)
  const [assignmentRows, submissionRows, latestProgress] = await Promise.all([
    classroomIds.length > 0
      ? db.select().from(assignments)
          .where(and(inArray(assignments.classroomId, classroomIds), eq(assignments.status, 'published')))
          .orderBy(desc(assignments.createdAt))
      : Promise.resolve([]),
    db.select().from(studentSubmissions)
      .where(eq(studentSubmissions.studentId, session.id))
      .orderBy(desc(studentSubmissions.createdAt)).limit(12),
    findLatestLessonProgress(session.id),
  ])
  const completedAssignmentIds = new Set(submissionRows.map((row) => row.assignmentId).filter(Boolean))
  const averagePercent = submissionRows.length > 0
    ? Math.round(submissionRows.reduce((sum, row) => sum + percent(row.score, row.total), 0) / submissionRows.length)
    : null

  const resume = latestProgress ? toLessonProgressDto(latestProgress) : null
  return {
    role: 'student',
    name: session.name,
    stats: [
      { label: 'Bài cần làm', value: String(assignmentRows.filter((row) => !completedAssignmentIds.has(row.id)).length), note: 'Ưu tiên theo hạn nộp' },
      { label: 'Điểm trung bình', value: averagePercent === null ? '—' : `${averagePercent}%`, note: 'Từ các lần làm gần nhất' },
      { label: 'Lớp đang học', value: String(memberships.length), note: 'Lớp đã được giáo viên xác nhận' },
    ],
    classrooms: memberships.map((membership) => ({
      id: membership.classroomId,
      name: membership.classroomName,
      studentCount: 0,
      assignmentCount: assignmentRows.filter((row) => row.classroomId === membership.classroomId).length,
      averagePercent,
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
