import { and, asc, desc, eq, inArray, isNull, ne, notInArray, or, sql } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import {
  academicYears,
  assessmentDefinitions,
  assessmentDefinitionVersions,
  classroomExams,
  classroomMemberships,
  classrooms,
  learningUsers,
  practicalActivityVersions,
  practicalSubmissionAttempts,
  practicalSubmissions,
  studentLessonProgress,
  studentProfiles,
  studentSubmissions,
  teacherProfiles,
} from '@/db/schema'
import type { LearningSession } from '@/modules/identity/domain/session'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'
import { formatVietnamMobileNumber } from '@/lib/vietnamPhone'
import { getStudentAssessmentSummaries } from '@/modules/assessment/infrastructure/practiceMetricsRepository'
import type { StudentExamSummary, StudentPracticeSummary } from '@/modules/assessment/domain/practiceMetrics'
import { getStudentLearningRecord } from '@/modules/learning/infrastructure/studentLearningRecordRepository'
import { getStudentWork } from '@/modules/learning/infrastructure/studentWorkRepository'
import { canManageStudent } from '../domain/managementAuthorization'
import { findCurrentAcademicYear, findRegistrationYear } from '@/modules/management/infrastructure/managementV2Repository'

type OverviewProgressRow = {
  studentId: string
  lessonKey: string
  percent: number
  lastActivityAt: number | null
}

type OverviewMembershipRow = {
  studentId: string
  classroomId: string
  classroomName: string
  gradeLevel: number | null
  academicYearId: string
  academicYearLabel: string | null
}

function percentageFromScore10(value: number | null): number | null {
  return value === null ? null : Math.round(value * 10)
}

export async function getManagementOverview(session: LearningSession) {
  if (!isDbConfigured()) throw new Error('Database chưa cấu hình.')

  const [allStudents, allStudentProfiles, allTeachers, allTeacherProfiles, currentAcademicYear, registrationAcademicYear] = await Promise.all([
    db.select({
      id: learningUsers.id,
      name: learningUsers.name,
      username: learningUsers.username,
      archivedUsername: learningUsers.archivedUsername,
      status: learningUsers.status,
      archivedAt: learningUsers.archivedAt,
      archiveReason: learningUsers.archiveReason,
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
      archivedAt: learningUsers.archivedAt,
      archiveReason: learningUsers.archiveReason,
      mustChangePassword: learningUsers.mustChangePassword,
      phoneNumber: learningUsers.phoneNumber,
      createdAt: learningUsers.createdAt,
    }).from(learningUsers)
      .where(eq(learningUsers.role, 'teacher'))
      .orderBy(desc(learningUsers.createdAt)),
    db.select().from(teacherProfiles),
    findCurrentAcademicYear(),
    findRegistrationYear(),
  ])

  const studentProfileById = new Map(allStudentProfiles.map((profile) => [profile.userId, profile]))
  const teacherProfileById = new Map(allTeacherProfiles.map((profile) => [profile.userId, profile]))
  const teacherById = new Map(allTeachers.map((teacher) => [teacher.id, teacher]))
  const studentById = new Map(allStudents.map((student) => [student.id, student]))
  const students = session.role === 'admin'
    ? allStudents
    : allStudents.filter((student) => studentProfileById.get(student.id)?.teacherId === session.id)
  const studentIds = students.map((student) => student.id)
  const [pendingPracticalRow] = session.role === 'teacher' && studentIds.length > 0
    ? await db.select({ count: sql<number>`count(*)` }).from(practicalSubmissions)
      .innerJoin(practicalActivityVersions, eq(practicalSubmissions.activityVersionId, practicalActivityVersions.id))
      .leftJoin(practicalSubmissionAttempts, eq(practicalSubmissions.latestAttemptId, practicalSubmissionAttempts.id))
      .where(and(
        inArray(practicalSubmissions.studentId, studentIds),
        eq(practicalActivityVersions.activityKey, 'creative_build'),
        eq(practicalSubmissions.status, 'submitted'),
        isNull(practicalSubmissionAttempts.teacherViewedAt),
      ))
    : [{ count: 0 }]
  const managedClassrooms = await db.select({
    id: classrooms.id,
    name: classrooms.name,
    gradeLevel: classrooms.gradeLevel,
    status: classrooms.status,
    currentTeacherId: classrooms.currentTeacherId,
    academicYearId: classrooms.academicYearId,
  }).from(classrooms)
    .where(and(
      session.role === 'teacher' ? eq(classrooms.currentTeacherId, session.id) : undefined,
      or(isNull(classrooms.previousStatus), ne(classrooms.previousStatus, 'discarded')),
    ))
    .orderBy(asc(classrooms.gradeLevel), asc(classrooms.name))
  const managedClassroomIds = managedClassrooms.map((classroom) => classroom.id)
  const [examCountRow] = managedClassroomIds.length > 0
    ? await db.select({ count: sql<number>`count(*)` }).from(classroomExams)
      .where(and(
        inArray(classroomExams.classroomId, managedClassroomIds),
        notInArray(classroomExams.status, ['cancelled', 'archived']),
      ))
    : [{ count: 0 }]

  let progressRows: OverviewProgressRow[] = []
  let membershipRows: OverviewMembershipRow[] = []
  let practiceSummaries = new Map<string, StudentPracticeSummary>()
  let examSummaries = new Map<string, StudentExamSummary>()
  if (studentIds.length > 0) {
    const [nextProgressRows, assessmentSummaries, nextMembershipRows] = await Promise.all([
      db.select({
        studentId: studentLessonProgress.studentId,
        lessonKey: studentLessonProgress.lessonKey,
        percent: sql<number>`max(${studentLessonProgress.percent})`,
        lastActivityAt: sql<number | null>`max(${studentLessonProgress.lastActivityAt})`,
      }).from(studentLessonProgress)
        .where(inArray(studentLessonProgress.studentId, studentIds))
        .groupBy(studentLessonProgress.studentId, studentLessonProgress.lessonKey),
      getStudentAssessmentSummaries(studentIds),
      db.select({
        studentId: classroomMemberships.studentId,
        classroomId: classrooms.id,
        classroomName: classrooms.name,
        gradeLevel: classrooms.gradeLevel,
        academicYearId: classroomMemberships.academicYearId,
        academicYearLabel: academicYears.label,
      }).from(classroomMemberships)
        .innerJoin(classrooms, eq(classrooms.id, classroomMemberships.classroomId))
        .leftJoin(academicYears, eq(academicYears.id, classroomMemberships.academicYearId))
        .where(and(
          inArray(classroomMemberships.studentId, studentIds),
          eq(classroomMemberships.status, 'active'),
          eq(classroomMemberships.isPrimary, 1),
        )),
    ])
    progressRows = nextProgressRows
    practiceSummaries = assessmentSummaries.practice
    examSummaries = assessmentSummaries.exams
    membershipRows = nextMembershipRows
  }

  const progressByStudent = new Map<string, typeof progressRows>()
  for (const row of progressRows) {
    const rows = progressByStudent.get(row.studentId) ?? []
    rows.push(row)
    progressByStudent.set(row.studentId, rows)
  }
  const studentCountByTeacher = new Map<string, number>()
  const membershipByStudent = new Map(membershipRows.map((membership) => [membership.studentId, membership]))
  const archivedStudentCountByTeacher = new Map<string, number>()
  const linkedStudentCountByTeacher = new Map<string, number>()
  for (const profile of allStudentProfiles) {
    linkedStudentCountByTeacher.set(profile.teacherId, (linkedStudentCountByTeacher.get(profile.teacherId) ?? 0) + 1)
    const student = studentById.get(profile.userId)
    if (student?.status === 'active') {
      studentCountByTeacher.set(profile.teacherId, (studentCountByTeacher.get(profile.teacherId) ?? 0) + 1)
    } else if (student?.status === 'archived') {
      archivedStudentCountByTeacher.set(profile.teacherId, (archivedStudentCountByTeacher.get(profile.teacherId) ?? 0) + 1)
    }
  }

  const visibleTeachers = session.role === 'admin'
    ? allTeachers
    : allTeachers.filter((teacher) => teacher.id === session.id)

  return {
    role: session.role,
    currentAcademicYearId: currentAcademicYear?.id ?? null,
    registrationAcademicYearId: registrationAcademicYear?.id ?? null,
    pendingPracticalCount: pendingPracticalRow?.count ?? 0,
    classrooms: managedClassrooms,
    deployedExamCount: examCountRow?.count ?? 0,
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
        archivedStudentCount: archivedStudentCountByTeacher.get(teacher.id) ?? 0,
        linkedStudentCount: linkedStudentCountByTeacher.get(teacher.id) ?? 0,
      }
    }),
    students: students.map((student) => {
      const profile = studentProfileById.get(student.id)
      const teacher = profile ? teacherById.get(profile.teacherId) : null
      const teacherProfile = teacher ? teacherProfileById.get(teacher.id) : null
      const teacherTitle = isTeacherTitle(teacherProfile?.teacherTitle) ? teacherProfile.teacherTitle : null
      const progress = progressByStudent.get(student.id) ?? []
      const practice = practiceSummaries.get(student.id)
      const exams = examSummaries.get(student.id)
      const membership = membershipByStudent.get(student.id)
      return {
        ...student,
        username: student.status === 'archived' ? student.archivedUsername ?? student.username : student.username,
        mustChangePassword: Boolean(student.mustChangePassword),
        teacherId: profile?.teacherId ?? null,
        teacherName: teacher ? formatTeacherName(teacher.name, teacherTitle) : null,
        classroom: membership ? {
          id: membership.classroomId,
          name: membership.classroomName,
          gradeLevel: membership.gradeLevel,
          academicYearId: membership.academicYearId,
          academicYearLabel: membership.academicYearLabel,
        } : null,
        progress: progress.map((item) => ({
          lessonKey: item.lessonKey,
          percent: item.percent,
          lastActivityAt: item.lastActivityAt,
        })),
        latestActivityAt: [practice?.latestSubmissionAt, exams?.latestSubmissionAt].reduce<number | null>((latest, at) => (
          at !== null && at !== undefined && (latest === null || at > latest) ? at : latest
        ), progress.reduce<number | null>((latest, item) => (
          item.lastActivityAt !== null && (latest === null || item.lastActivityAt > latest)
            ? item.lastActivityAt
            : latest
        ), null)),
        completedQuizCount: practice?.completedQuizCount ?? 0,
        averageScore10: practice?.averageScore10 ?? null,
        bestScore10: practice?.bestScore10 ?? null,
        completedExamCount: exams?.completedExamCount ?? 0,
        examAverageScore10: exams?.averageScore10 ?? null,
        examBestScore10: exams?.bestScore10 ?? null,
        latestExamSubmissionAt: exams?.latestSubmissionAt ?? null,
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
    archivedUsername: learningUsers.archivedUsername,
    status: learningUsers.status,
  }).from(learningUsers)
    .where(and(eq(learningUsers.id, studentId), eq(learningUsers.role, 'student')))
    .limit(1)
  if (!student) return null

  const [profile] = await db.select().from(studentProfiles)
    .where(eq(studentProfiles.userId, studentId))
    .limit(1)
  if (!canManageStudent(session, profile?.teacherId ?? null)) return 'forbidden' as const

  const [teacher, learningRecord, examAttempts, work] = await Promise.all([
    profile
      ? db.select({
          id: learningUsers.id,
          name: learningUsers.name,
          teacherTitle: teacherProfiles.teacherTitle,
        }).from(learningUsers)
          .leftJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
          .where(eq(learningUsers.id, profile.teacherId)).limit(1)
      : Promise.resolve([]),
    getStudentLearningRecord(studentId),
    db.select({
      id: studentSubmissions.id,
      examId: classroomExams.id,
      title: assessmentDefinitions.title,
      classroomName: classrooms.name,
      score: studentSubmissions.score,
      total: studentSubmissions.total,
      createdAt: studentSubmissions.createdAt,
      examStatus: classroomExams.status,
    }).from(studentSubmissions)
      .innerJoin(classroomExams, eq(classroomExams.id, studentSubmissions.classroomExamId))
      .innerJoin(classrooms, eq(classrooms.id, classroomExams.classroomId))
      .innerJoin(assessmentDefinitionVersions, eq(assessmentDefinitionVersions.id, classroomExams.definitionVersionId))
      .innerJoin(assessmentDefinitions, eq(assessmentDefinitions.id, assessmentDefinitionVersions.definitionId))
      .where(and(
        eq(studentSubmissions.studentId, studentId),
        eq(studentSubmissions.source, 'classroom_exam'),
      ))
      .orderBy(desc(studentSubmissions.createdAt)),
    getStudentWork(studentId, session.role === 'teacher' ? session.id : undefined),
  ])

  return {
    student: {
      ...student,
      username: student.status === 'archived' ? student.archivedUsername ?? student.username : student.username,
      teacherId: profile?.teacherId ?? null,
      teacherName: teacher[0]
        ? formatTeacherName(
            teacher[0].name,
            isTeacherTitle(teacher[0].teacherTitle) ? teacher[0].teacherTitle : null,
          )
        : null,
    },
    learningRecord,
    examAttempts: examAttempts.filter((attempt) => attempt.total > 0),
    work,
  }
}
