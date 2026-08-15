import { NextResponse } from 'next/server'
import { desc, eq, sql } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import {
  classroomStudents,
  classrooms,
  learningUsers,
  studentLessonProgress,
  studentSubmissions,
} from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'

export const runtime = 'nodejs'

export async function GET() {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('admin')
  if (!auth.ok || auth.session.role !== 'admin') {
    return NextResponse.json({ error: 'Chỉ admin được xem danh sách tài khoản.' }, { status: 403 })
  }

  const rows = await db.select({
    id: learningUsers.id,
    name: learningUsers.name,
    username: learningUsers.username,
    role: learningUsers.role,
    status: learningUsers.status,
    mustChangePassword: learningUsers.mustChangePassword,
    createdAt: learningUsers.createdAt,
    latestActivityAt: sql<number | null>`max(${studentLessonProgress.lastActivityAt})`,
  }).from(learningUsers)
    .leftJoin(studentLessonProgress, eq(studentLessonProgress.studentId, learningUsers.id))
    .groupBy(learningUsers.id)
    .orderBy(desc(learningUsers.createdAt))

  const classroomRows = await db.select({
    studentId: classroomStudents.studentId,
    classroomName: classrooms.name,
  }).from(classroomStudents)
    .innerJoin(classrooms, eq(classrooms.id, classroomStudents.classroomId))
  const classroomNamesByStudent = new Map<string, string[]>()
  for (const item of classroomRows) {
    const names = classroomNamesByStudent.get(item.studentId) ?? []
    if (!names.includes(item.classroomName)) names.push(item.classroomName)
    classroomNamesByStudent.set(item.studentId, names)
  }

  const stats = await db.select({
    studentId: studentSubmissions.studentId,
    attempts: sql<number>`count(*)`,
    averagePercent: sql<number | null>`avg(case when ${studentSubmissions.total} > 0 then 100.0 * ${studentSubmissions.score} / ${studentSubmissions.total} end)`,
  }).from(studentSubmissions).groupBy(studentSubmissions.studentId)
  const statsByStudent = new Map(stats.map((item) => [item.studentId, item]))

  const cubeProgressRows = await db.select({
    studentId: studentLessonProgress.studentId,
    percent: sql<number>`max(${studentLessonProgress.percent})`,
    lastActivityAt: sql<number | null>`max(${studentLessonProgress.lastActivityAt})`,
  }).from(studentLessonProgress)
    .where(eq(studentLessonProgress.lessonKey, 'cube'))
    .groupBy(studentLessonProgress.studentId)
  const cubeProgressByStudent = new Map(cubeProgressRows.map((item) => [item.studentId, item]))

  const cubeSubmissionRows = await db.select({
    studentId: studentSubmissions.studentId,
    attempts: sql<number>`count(*)`,
    averagePercent: sql<number | null>`avg(case when ${studentSubmissions.total} > 0 then 100.0 * ${studentSubmissions.score} / ${studentSubmissions.total} end)`,
    bestPercent: sql<number | null>`max(case when ${studentSubmissions.total} > 0 then 100.0 * ${studentSubmissions.score} / ${studentSubmissions.total} end)`,
  }).from(studentSubmissions)
    .where(eq(studentSubmissions.shapeKey, 'cube'))
    .groupBy(studentSubmissions.studentId)
  const cubeStatsByStudent = new Map(cubeSubmissionRows.map((item) => [item.studentId, item]))

  return NextResponse.json({
    users: rows.map((user) => ({
      ...user,
      mustChangePassword: Boolean(user.mustChangePassword),
      classroomNames: classroomNamesByStudent.get(user.id) ?? [],
      attempts: statsByStudent.get(user.id)?.attempts ?? 0,
      averagePercent: statsByStudent.get(user.id)?.averagePercent === null
        ? null
        : Math.round(statsByStudent.get(user.id)?.averagePercent ?? 0),
      cube: {
        progressPercent: cubeProgressByStudent.get(user.id)?.percent ?? 0,
        latestActivityAt: cubeProgressByStudent.get(user.id)?.lastActivityAt ?? null,
        attempts: cubeStatsByStudent.get(user.id)?.attempts ?? 0,
        averagePercent: cubeStatsByStudent.get(user.id)?.averagePercent === null
          ? null
          : Math.round(cubeStatsByStudent.get(user.id)?.averagePercent ?? 0),
        bestPercent: cubeStatsByStudent.get(user.id)?.bestPercent === null
          ? null
          : Math.round(cubeStatsByStudent.get(user.id)?.bestPercent ?? 0),
      },
    })),
  })
}
