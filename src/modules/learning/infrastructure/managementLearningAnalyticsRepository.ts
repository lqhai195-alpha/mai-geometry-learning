import { and, desc, eq, inArray, lte } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import {
  academicYears,
  assignments,
  classroomMemberships,
  classroomReportingSnapshots,
  classrooms,
  learningUsers,
  studentLessonProgress,
  studentProfiles,
  studentSubmissions,
} from '@/db/schema'
import type { LearningSession } from '@/modules/identity/domain/session'
import { canManageStudent } from '@/modules/identity/domain/managementAuthorization'
import { findCurrentAcademicYear } from '@/modules/management/infrastructure/managementV2Repository'
import {
  summarizeLearningAnalyticsAttempts,
  type LearningAnalyticsAttemptSummary,
} from '../domain/managementLearningAnalytics'

type ClassroomFilter = 'all' | 'unassigned' | string

type ScopedStudent = {
  id: string
  name: string
  username: string
  teacherId: string
}

type CurrentMembership = {
  studentId: string
  classroomId: string
  classroomName: string
  gradeLevel: number | null
  academicYearLabel: string | null
}

function emptyAttemptSummary(): LearningAnalyticsAttemptSummary {
  return {
    attemptCount: 0,
    latestScore: null,
    latestTotal: null,
    latestScore10: null,
    bestScore10: null,
    latestAt: null,
  }
}

async function listScopedStudents(session: LearningSession): Promise<ScopedStudent[]> {
  const conditions = [
    eq(learningUsers.role, 'student'),
    eq(learningUsers.status, 'active'),
  ]
  if (session.role === 'teacher') conditions.push(eq(studentProfiles.teacherId, session.id))

  return db.select({
    id: learningUsers.id,
    name: learningUsers.name,
    username: learningUsers.username,
    teacherId: studentProfiles.teacherId,
  }).from(learningUsers)
    .innerJoin(studentProfiles, eq(studentProfiles.userId, learningUsers.id))
    .where(and(...conditions))
}

async function currentMemberships(studentIds: string[]): Promise<Map<string, CurrentMembership>> {
  if (studentIds.length === 0) return new Map()
  const currentYear = await findCurrentAcademicYear()
  const conditions = [
    inArray(classroomMemberships.studentId, studentIds),
    eq(classroomMemberships.status, 'active'),
    eq(classroomMemberships.isPrimary, 1),
  ]
  if (currentYear) conditions.push(eq(classroomMemberships.academicYearId, currentYear.id))

  const rows = await db.select({
    studentId: classroomMemberships.studentId,
    classroomId: classrooms.id,
    classroomName: classrooms.name,
    gradeLevel: classrooms.gradeLevel,
    academicYearLabel: academicYears.label,
  }).from(classroomMemberships)
    .innerJoin(classrooms, eq(classrooms.id, classroomMemberships.classroomId))
    .leftJoin(academicYears, eq(academicYears.id, classroomMemberships.academicYearId))
    .where(and(...conditions))
    .orderBy(desc(classroomMemberships.joinedAt))

  const memberships = new Map<string, CurrentMembership>()
  for (const row of rows) {
    if (!memberships.has(row.studentId)) memberships.set(row.studentId, row)
  }
  return memberships
}

async function classroomIsInScope(session: LearningSession, classroomId: string): Promise<boolean> {
  const conditions = [eq(classrooms.id, classroomId)]
  if (session.role === 'teacher') conditions.push(eq(classrooms.currentTeacherId, session.id))
  const [classroom] = await db.select({ id: classrooms.id }).from(classrooms)
    .where(and(...conditions))
    .limit(1)
  return Boolean(classroom)
}

export async function getManagedStudentLearningAnalytics(
  session: LearningSession,
  input: { view: 'topic' | 'practice'; classroomId: ClassroomFilter; lessonKey?: string },
) {
  if (!isDbConfigured()) throw new Error('Database chưa cấu hình.')
  if (input.classroomId !== 'all' && input.classroomId !== 'unassigned') {
    if (!await classroomIsInScope(session, input.classroomId)) return null
    const [classroom] = await db.select().from(classrooms).where(eq(classrooms.id, input.classroomId)).limit(1)
    if (classroom && ['closed', 'archived'].includes(classroom.status)) {
      const historicalStudents = await db.selectDistinct({
        id: learningUsers.id, name: learningUsers.name, username: learningUsers.username,
        teacherId: studentProfiles.teacherId,
      }).from(classroomMemberships)
        .innerJoin(learningUsers, eq(learningUsers.id, classroomMemberships.studentId))
        .innerJoin(studentProfiles, eq(studentProfiles.userId, learningUsers.id))
        .where(eq(classroomMemberships.classroomId, classroom.id))
      const [snapshot] = await db.select().from(classroomReportingSnapshots)
        .where(eq(classroomReportingSnapshots.classroomId, classroom.id)).limit(1)
      const attempts = await db.select({
        id: studentSubmissions.id, studentId: studentSubmissions.studentId,
        score: studentSubmissions.score, total: studentSubmissions.total,
        createdAt: studentSubmissions.createdAt,
      }).from(studentSubmissions).where(and(
        eq(studentSubmissions.classroomIdAtSubmission, classroom.id),
        eq(studentSubmissions.source, input.view === 'topic' ? 'lesson_practice' : 'self_practice'),
        ...(input.lessonKey ? [eq(studentSubmissions.shapeKey, input.lessonKey)] : []),
        ...((classroom.closedAt ?? classroom.archivedAt) ? [lte(studentSubmissions.createdAt, (classroom.closedAt ?? classroom.archivedAt)!)] : []),
      ))
      const attemptsByStudent = summarizeLearningAnalyticsAttempts(attempts)
      const progressRows = input.view === 'topic' ? await db.select({
        id: studentLessonProgress.id, studentId: studentLessonProgress.studentId,
        percent: studentLessonProgress.percent, status: studentLessonProgress.status,
        currentStepId: studentLessonProgress.currentStepId,
        lastActivityAt: studentLessonProgress.lastActivityAt,
      }).from(studentLessonProgress)
        .innerJoin(assignments, eq(assignments.id, studentLessonProgress.assignmentId))
        .where(and(
          eq(assignments.classroomId, classroom.id),
          eq(studentLessonProgress.lessonKey, input.lessonKey!),
          ...((classroom.closedAt ?? classroom.archivedAt) ? [lte(studentLessonProgress.lastActivityAt, (classroom.closedAt ?? classroom.archivedAt)!)] : []),
        )) : []
      const progressByStudent = new Map<string, (typeof progressRows)[number]>()
      for (const row of progressRows) {
        const previous = progressByStudent.get(row.studentId)
        if (!previous || row.percent > previous.percent) progressByStudent.set(row.studentId, row)
      }
      return {
        view: input.view, historical: true, snapshot: snapshot ?? null,
        rows: historicalStudents.map((student) => ({
          studentId: student.id, name: student.name, username: student.username,
          teacherId: student.teacherId,
          classroom: { studentId: student.id, classroomId: classroom.id, classroomName: classroom.name,
            gradeLevel: classroom.gradeLevel, academicYearLabel: null },
          progress: progressByStudent.get(student.id) ?? null,
          practice: attemptsByStudent.get(student.id) ?? emptyAttemptSummary(),
        })),
      }
    }
  }

  const scopedStudents = await listScopedStudents(session)
  const membershipByStudent = await currentMemberships(scopedStudents.map((student) => student.id))
  const students = scopedStudents.filter((student) => {
    const membership = membershipByStudent.get(student.id)
    if (input.classroomId === 'all') return true
    if (input.classroomId === 'unassigned') return !membership
    return membership?.classroomId === input.classroomId
  })
  const studentIds = students.map((student) => student.id)

  if (input.view === 'topic') {
    const lessonKey = input.lessonKey!
    const [progressRows, attemptRows] = studentIds.length === 0 ? [[], []] : await Promise.all([
      db.select({
        id: studentLessonProgress.id,
        studentId: studentLessonProgress.studentId,
        percent: studentLessonProgress.percent,
        status: studentLessonProgress.status,
        currentStepId: studentLessonProgress.currentStepId,
        lastActivityAt: studentLessonProgress.lastActivityAt,
      }).from(studentLessonProgress)
        .where(and(
          inArray(studentLessonProgress.studentId, studentIds),
          eq(studentLessonProgress.lessonKey, lessonKey),
        )),
      db.select({
        id: studentSubmissions.id,
        studentId: studentSubmissions.studentId,
        score: studentSubmissions.score,
        total: studentSubmissions.total,
        createdAt: studentSubmissions.createdAt,
      }).from(studentSubmissions)
        .where(and(
          inArray(studentSubmissions.studentId, studentIds),
          eq(studentSubmissions.source, 'lesson_practice'),
          eq(studentSubmissions.shapeKey, lessonKey),
        )),
    ])
    const progressByStudent = new Map<string, (typeof progressRows)[number]>()
    for (const row of progressRows) {
      const current = progressByStudent.get(row.studentId)
      if (!current || row.percent > current.percent || (row.percent === current.percent && row.lastActivityAt > current.lastActivityAt)) {
        progressByStudent.set(row.studentId, row)
      }
    }
    const attemptsByStudent = summarizeLearningAnalyticsAttempts(attemptRows)

    return {
      view: input.view,
      rows: students.map((student) => ({
        studentId: student.id,
        name: student.name,
        username: student.username,
        teacherId: student.teacherId,
        classroom: membershipByStudent.get(student.id) ?? null,
        progress: progressByStudent.get(student.id) ?? null,
        practice: attemptsByStudent.get(student.id) ?? emptyAttemptSummary(),
      })),
    }
  }

  const practiceConditions = studentIds.length === 0 ? [] : [
    inArray(studentSubmissions.studentId, studentIds),
    eq(studentSubmissions.source, 'self_practice'),
  ]
  if (studentIds.length > 0 && input.lessonKey) practiceConditions.push(eq(studentSubmissions.shapeKey, input.lessonKey))

  const attemptRows = studentIds.length === 0 ? [] : await db.select({
    id: studentSubmissions.id,
    studentId: studentSubmissions.studentId,
    score: studentSubmissions.score,
    total: studentSubmissions.total,
    createdAt: studentSubmissions.createdAt,
  }).from(studentSubmissions)
    .where(and(...practiceConditions))
  const attemptsByStudent = summarizeLearningAnalyticsAttempts(attemptRows)

  return {
    view: input.view,
    rows: students.map((student) => ({
      studentId: student.id,
      name: student.name,
      username: student.username,
      teacherId: student.teacherId,
      classroom: membershipByStudent.get(student.id) ?? null,
      practice: attemptsByStudent.get(student.id) ?? emptyAttemptSummary(),
    })),
  }
}

export async function getManagedStudentPracticeHistory(session: LearningSession, studentId: string) {
  if (!isDbConfigured()) throw new Error('Database chưa cấu hình.')
  const [student] = await db.select({
    id: learningUsers.id,
    name: learningUsers.name,
    username: learningUsers.username,
    teacherId: studentProfiles.teacherId,
  }).from(learningUsers)
    .innerJoin(studentProfiles, eq(studentProfiles.userId, learningUsers.id))
    .where(and(eq(learningUsers.id, studentId), eq(learningUsers.role, 'student')))
    .limit(1)
  if (!student) return null
  if (!canManageStudent(session, student.teacherId)) return 'forbidden' as const

  const attempts = await db.select({
    id: studentSubmissions.id,
    shapeKey: studentSubmissions.shapeKey,
    score: studentSubmissions.score,
    total: studentSubmissions.total,
    createdAt: studentSubmissions.createdAt,
  }).from(studentSubmissions)
    .where(and(
      eq(studentSubmissions.studentId, studentId),
      eq(studentSubmissions.source, 'self_practice'),
    ))
    .orderBy(desc(studentSubmissions.createdAt), desc(studentSubmissions.id))

  return {
    student: { id: student.id, name: student.name, username: student.username },
    attempts: attempts.filter((attempt) => attempt.total > 0),
  }
}
