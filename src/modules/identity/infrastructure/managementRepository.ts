import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import {
  learningUsers,
  studentLessonProgress,
  studentProfiles,
  studentSubmissions,
  teacherProfiles,
} from '@/db/schema'
import type { LearningSession } from '@/lib/learningAuth'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'
import { formatVietnamMobileNumber } from '@/lib/vietnamPhone'
import { getStudentPracticeSummaries } from '@/modules/assessment/infrastructure/practiceMetricsRepository'
import type { StudentPracticeSummary } from '@/modules/assessment/domain/practiceMetrics'
import { canManageStudent } from '../domain/managementAuthorization'

type OverviewProgressRow = {
  studentId: string
  lessonKey: string
  percent: number
  lastActivityAt: number | null
}

function percentageFromScore10(value: number | null): number | null {
  return value === null ? null : Math.round(value * 10)
}

function parseStringArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value) as unknown
    return Array.isArray(parsed) && parsed.every((item) => typeof item === 'string') ? parsed : []
  } catch {
    return []
  }
}

export async function getManagementOverview(session: LearningSession) {
  if (!isDbConfigured()) throw new Error('Database chưa cấu hình.')

  const [allStudents, allStudentProfiles, allTeachers, allTeacherProfiles] = await Promise.all([
    db.select({
      id: learningUsers.id,
      name: learningUsers.name,
      username: learningUsers.username,
      status: learningUsers.status,
      mustChangePassword: learningUsers.mustChangePassword,
      createdAt: learningUsers.createdAt,
    }).from(learningUsers)
      .where(eq(learningUsers.role, 'student'))
      .orderBy(desc(learningUsers.createdAt)),
    db.select().from(studentProfiles),
    db.select({
      id: learningUsers.id,
      name: learningUsers.name,
      username: learningUsers.username,
      status: learningUsers.status,
      mustChangePassword: learningUsers.mustChangePassword,
      phoneNumber: learningUsers.phoneNumber,
      createdAt: learningUsers.createdAt,
    }).from(learningUsers)
      .where(eq(learningUsers.role, 'teacher'))
      .orderBy(desc(learningUsers.createdAt)),
    db.select().from(teacherProfiles),
  ])

  const studentProfileById = new Map(allStudentProfiles.map((profile) => [profile.userId, profile]))
  const teacherProfileById = new Map(allTeacherProfiles.map((profile) => [profile.userId, profile]))
  const teacherById = new Map(allTeachers.map((teacher) => [teacher.id, teacher]))
  const students = session.role === 'admin'
    ? allStudents
    : allStudents.filter((student) => studentProfileById.get(student.id)?.teacherId === session.id)
  const studentIds = students.map((student) => student.id)

  let progressRows: OverviewProgressRow[] = []
  let practiceSummaries = new Map<string, StudentPracticeSummary>()
  if (studentIds.length > 0) {
    [progressRows, practiceSummaries] = await Promise.all([
      db.select({
        studentId: studentLessonProgress.studentId,
        lessonKey: studentLessonProgress.lessonKey,
        percent: sql<number>`max(${studentLessonProgress.percent})`,
        lastActivityAt: sql<number | null>`max(${studentLessonProgress.lastActivityAt})`,
      }).from(studentLessonProgress)
        .where(inArray(studentLessonProgress.studentId, studentIds))
        .groupBy(studentLessonProgress.studentId, studentLessonProgress.lessonKey),
      getStudentPracticeSummaries(studentIds),
    ])
  }

  const progressByStudent = new Map<string, typeof progressRows>()
  for (const row of progressRows) {
    const rows = progressByStudent.get(row.studentId) ?? []
    rows.push(row)
    progressByStudent.set(row.studentId, rows)
  }
  const studentCountByTeacher = new Map<string, number>()
  for (const profile of allStudentProfiles) {
    studentCountByTeacher.set(profile.teacherId, (studentCountByTeacher.get(profile.teacherId) ?? 0) + 1)
  }

  const visibleTeachers = session.role === 'admin'
    ? allTeachers
    : allTeachers.filter((teacher) => teacher.id === session.id)

  return {
    role: session.role,
    teachers: visibleTeachers.map((teacher) => {
      const profile = teacherProfileById.get(teacher.id)
      const teacherTitle = isTeacherTitle(profile?.teacherTitle) ? profile.teacherTitle : null
      return {
        ...teacher,
        rawName: teacher.name,
        name: formatTeacherName(teacher.name, teacherTitle),
        teacherTitle,
        mustChangePassword: Boolean(teacher.mustChangePassword),
        teacherCode: profile?.teacherCode ?? null,
        codeStatus: profile?.codeStatus ?? 'missing',
        phoneNumber: teacher.phoneNumber,
        displayPhone: teacher.phoneNumber ? formatVietnamMobileNumber(teacher.phoneNumber) : null,
        studentCount: studentCountByTeacher.get(teacher.id) ?? 0,
      }
    }),
    students: students.map((student) => {
      const profile = studentProfileById.get(student.id)
      const teacher = profile ? teacherById.get(profile.teacherId) : null
      const teacherProfile = teacher ? teacherProfileById.get(teacher.id) : null
      const teacherTitle = isTeacherTitle(teacherProfile?.teacherTitle) ? teacherProfile.teacherTitle : null
      const progress = progressByStudent.get(student.id) ?? []
      const practice = practiceSummaries.get(student.id)
      return {
        ...student,
        mustChangePassword: Boolean(student.mustChangePassword),
        teacherId: profile?.teacherId ?? null,
        teacherName: teacher ? formatTeacherName(teacher.name, teacherTitle) : null,
        progress: progress.map((item) => ({
          lessonKey: item.lessonKey,
          percent: item.percent,
          lastActivityAt: item.lastActivityAt,
        })),
        latestActivityAt: progress.reduce<number | null>((latest, item) => (
          item.lastActivityAt !== null && (latest === null || item.lastActivityAt > latest)
            ? item.lastActivityAt
            : latest
        ), null),
        completedQuizCount: practice?.completedQuizCount ?? 0,
        averageScore10: practice?.averageScore10 ?? null,
        bestScore10: practice?.bestScore10 ?? null,
        attempts: practice?.completedQuizCount ?? 0,
        averagePercent: percentageFromScore10(practice?.averageScore10 ?? null),
        bestPercent: percentageFromScore10(practice?.bestScore10 ?? null),
        latestSubmissionAt: practice?.latestSubmissionAt ?? null,
      }
    }),
  }
}

export async function getManagedStudentDetails(session: LearningSession, studentId: string) {
  if (!isDbConfigured()) throw new Error('Database chưa cấu hình.')

  const [student] = await db.select({
    id: learningUsers.id,
    name: learningUsers.name,
    username: learningUsers.username,
    status: learningUsers.status,
  }).from(learningUsers)
    .where(and(eq(learningUsers.id, studentId), eq(learningUsers.role, 'student')))
    .limit(1)
  if (!student) return null

  const [profile] = await db.select().from(studentProfiles)
    .where(eq(studentProfiles.userId, studentId))
    .limit(1)
  if (!canManageStudent(session, profile?.teacherId ?? null)) return 'forbidden' as const

  const [teacher, progressRows, submissionRows] = await Promise.all([
    profile
      ? db.select({
          id: learningUsers.id,
          name: learningUsers.name,
          teacherTitle: teacherProfiles.teacherTitle,
        }).from(learningUsers)
          .leftJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
          .where(eq(learningUsers.id, profile.teacherId)).limit(1)
      : Promise.resolve([]),
    db.select({
      id: studentLessonProgress.id,
      lessonKey: studentLessonProgress.lessonKey,
      contextKey: studentLessonProgress.contextKey,
      currentStepId: studentLessonProgress.currentStepId,
      status: studentLessonProgress.status,
      percent: studentLessonProgress.percent,
      lastActivityAt: studentLessonProgress.lastActivityAt,
      completedAt: studentLessonProgress.completedAt,
    }).from(studentLessonProgress)
      .where(eq(studentLessonProgress.studentId, studentId))
      .orderBy(desc(studentLessonProgress.lastActivityAt)),
    db.select({
      id: studentSubmissions.id,
      shapeKey: studentSubmissions.shapeKey,
      source: studentSubmissions.source,
      score: studentSubmissions.score,
      total: studentSubmissions.total,
      weakTopics: studentSubmissions.weakTopics,
      selfAssessment: studentSubmissions.selfAssessment,
      createdAt: studentSubmissions.createdAt,
    }).from(studentSubmissions)
      .where(eq(studentSubmissions.studentId, studentId))
      .orderBy(desc(studentSubmissions.createdAt))
      .limit(100),
  ])

  return {
    student: {
      ...student,
      teacherId: profile?.teacherId ?? null,
      teacherName: teacher[0]
        ? formatTeacherName(
            teacher[0].name,
            isTeacherTitle(teacher[0].teacherTitle) ? teacher[0].teacherTitle : null,
          )
        : null,
    },
    progress: progressRows,
    submissions: submissionRows.map((row) => ({
      ...row,
      weakTopics: parseStringArray(row.weakTopics),
      percent: row.total > 0 ? Math.round(row.score / row.total * 100) : 0,
    })),
  }
}
