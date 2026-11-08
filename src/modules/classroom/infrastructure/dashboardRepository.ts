import { and, desc, eq, gte, inArray, notInArray } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import {
  assignments,
  classroomMemberships,
  classroomStudents,
  classrooms,
  learningUsers,
  studentProfiles,
  studentLessonProgress,
  studentSubmissions,
  teacherProfiles,
} from '@/db/schema'
import type { LearningSession } from '@/modules/identity/domain/session'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'
import { vietnamMobileContact } from '@/lib/vietnamPhone'
import { averageStudentScores } from '@/modules/assessment/domain/practiceMetrics'
import { getStudentPracticeSummaries } from '@/modules/assessment/infrastructure/practiceMetricsRepository'
import { findLatestLessonProgress, toLessonProgressDto } from '@/modules/learning/infrastructure/progressRepository'
import { findCurrentAcademicYear } from '@/modules/management/infrastructure/managementV2Repository'
import type { LearningDashboardData } from '../domain/models'

function score10Label(value: number | null): string {
  if (value === null) return '—'
  return `${value.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/10`
}

function score10ToPercent(value: number | null): number | null {
  return value === null ? null : Math.round(value * 10)
}

function classroomLabel(name: string): string {
  return /^lớp\s/iu.test(name.trim()) ? name.trim() : `Lớp ${name.trim()}`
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
      .where(and(eq(classrooms.currentTeacherId, session.id), eq(classrooms.status, 'active'))),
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
        db.select({ classroomId: classroomMemberships.classroomId, studentId: classroomMemberships.studentId })
          .from(classroomMemberships).where(and(
            inArray(classroomMemberships.classroomId, classroomIds),
            eq(classroomMemberships.status, 'active'),
            eq(classroomMemberships.isPrimary, 1),
          )),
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
          .where(and(
            inArray(studentSubmissions.studentId, studentIds),
            notInArray(studentSubmissions.source, ['remediation', 'classroom_exam']),
            gte(studentSubmissions.createdAt, Math.floor(Date.now() / 1000) - 7 * 24 * 60 * 60),
          ))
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
      { label: 'Học sinh đang quản lý', value: String(studentIds.length), note: 'Tài khoản đang hoạt động' },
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

  const currentAcademicYear = await findCurrentAcademicYear()
  const membershipConditions = [
    eq(classroomMemberships.studentId, session.id),
    eq(classroomMemberships.status, 'active'),
    eq(classroomMemberships.isPrimary, 1),
    eq(classrooms.status, 'active'),
  ]
  if (currentAcademicYear) membershipConditions.push(eq(classroomMemberships.academicYearId, currentAcademicYear.id))

  let memberships = await db.select({
    classroomId: classroomMemberships.classroomId,
    classroomName: classrooms.name,
    teacherId: classrooms.currentTeacherId,
  }).from(classroomMemberships)
    .innerJoin(classrooms, eq(classroomMemberships.classroomId, classrooms.id))
    .where(and(...membershipConditions))
    .orderBy(desc(classroomMemberships.joinedAt))
    .limit(1)

  // Keep older local datasets readable while Management V2 is the source of truth.
  if (memberships.length === 0 && !currentAcademicYear) {
    memberships = await db.select({
      classroomId: classroomStudents.classroomId,
      classroomName: classrooms.name,
      teacherId: classrooms.currentTeacherId,
    }).from(classroomStudents)
      .innerJoin(classrooms, eq(classroomStudents.classroomId, classrooms.id))
      .where(and(eq(classroomStudents.studentId, session.id), eq(classrooms.status, 'active')))
      .orderBy(desc(classrooms.createdAt))
      .limit(1)
  }
  const classroomIds = memberships.map((membership) => membership.classroomId)
  const [studentProfile] = await db.select({ teacherId: studentProfiles.teacherId })
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, session.id))
    .limit(1)
  const currentTeacherId = memberships[0]?.teacherId ?? studentProfile?.teacherId ?? null

  const [assignmentRows, submissionRows, completedAssignments, latestProgress, teacherRows, practiceSummaries] = await Promise.all([
    classroomIds.length > 0
      ? db.select().from(assignments)
          .where(and(inArray(assignments.classroomId, classroomIds), eq(assignments.status, 'published')))
          .orderBy(desc(assignments.createdAt))
      : Promise.resolve([]),
    db.select().from(studentSubmissions)
      .where(and(
        eq(studentSubmissions.studentId, session.id),
        notInArray(studentSubmissions.source, ['remediation', 'classroom_exam']),
      ))
      .orderBy(desc(studentSubmissions.createdAt)).limit(12),
    db.select({ assignmentId: studentLessonProgress.assignmentId })
      .from(studentLessonProgress)
      .where(and(eq(studentLessonProgress.studentId, session.id), eq(studentLessonProgress.status, 'completed'))),
    findLatestLessonProgress(session.id),
    currentTeacherId
      ? db.select({
          name: learningUsers.name,
          phoneNumber: learningUsers.phoneNumber,
          teacherTitle: teacherProfiles.teacherTitle,
        }).from(learningUsers)
          .leftJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
          .where(and(
            eq(learningUsers.id, currentTeacherId),
            eq(learningUsers.role, 'teacher'),
            eq(learningUsers.status, 'active'),
          ))
          .limit(1)
      : Promise.resolve([]),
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
      { label: 'Giáo viên phụ trách', value: teacherName, note: memberships[0]?.classroomName ? classroomLabel(memberships[0].classroomName) : 'Chưa xếp lớp' },
      { label: 'Luyện tập đã hoàn thành', value: String(practice?.completedQuizCount ?? 0), note: 'Không tính trùng các lần làm lại' },
      { label: 'Điểm luyện tập trung bình', value: score10Label(practice?.averageScore10 ?? null), note: 'Lần làm gần nhất của mỗi đề' },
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
