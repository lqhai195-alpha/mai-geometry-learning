import { NextResponse } from 'next/server'
import { and, desc, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { isManagementV2ReadEnabled } from '@/core/config/managementV2'
import { db, isDbConfigured } from '@/db/client'
import { assignments, classroomMemberships, classroomStudents, classrooms, learningUsers, studentLessonProgress } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { isCoreLessonKey } from '@/modules/curriculum/domain/lesson'
import { legacyCurriculumAdapter } from '@/modules/curriculum/infrastructure/legacyCurriculumAdapter'
import { findCurrentAcademicYear } from '@/modules/management/infrastructure/managementV2Repository'

export const runtime = 'nodejs'

const schema = z.object({
  classroomId: z.string().uuid(),
  title: z.string().trim().min(3).max(160),
  shapeKey: z.string().trim().min(1).max(80),
  instructions: z.string().trim().max(1000).optional().nullable(),
  dueAt: z.number().int().positive().optional().nullable(),
})

export async function GET() {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('teacher')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ giáo viên được quản lý bài giao.' }, { status: auth.status })
  const rows = await db.select().from(assignments)
    .where(eq(assignments.teacherId, auth.session.id)).orderBy(desc(assignments.createdAt))
  const classroomIds = [...new Set(rows.map((row) => row.classroomId))]
  const assignmentIds = rows.map((row) => row.id)
  const v2ReadEnabled = isManagementV2ReadEnabled()
  const [classroomRows, memberships, legacyMemberships, progressRows] = await Promise.all([
    classroomIds.length ? db.select({ id: classrooms.id, status: classrooms.status }).from(classrooms)
      .where(inArray(classrooms.id, classroomIds)) : Promise.resolve([]),
    classroomIds.length ? db.select({
      classroomId: classroomMemberships.classroomId, studentId: learningUsers.id,
      name: learningUsers.name, userStatus: learningUsers.status,
      status: classroomMemberships.status, endedAt: classroomMemberships.endedAt,
    })
      .from(classroomMemberships)
      .innerJoin(learningUsers, eq(classroomMemberships.studentId, learningUsers.id))
      .where(and(inArray(classroomMemberships.classroomId, classroomIds), eq(classroomMemberships.isPrimary, 1))) : Promise.resolve([]),
    !v2ReadEnabled && classroomIds.length ? db.select({ classroomId: classroomStudents.classroomId, studentId: learningUsers.id, name: learningUsers.name })
      .from(classroomStudents).innerJoin(learningUsers, eq(classroomStudents.studentId, learningUsers.id))
      .where(and(inArray(classroomStudents.classroomId, classroomIds), eq(learningUsers.status, 'active'))) : Promise.resolve([]),
    assignmentIds.length ? db.select({ assignmentId: studentLessonProgress.assignmentId, studentId: studentLessonProgress.studentId, status: studentLessonProgress.status, percent: studentLessonProgress.percent })
      .from(studentLessonProgress).where(inArray(studentLessonProgress.assignmentId, assignmentIds)) : Promise.resolve([]),
  ])
  const classroomStatusById = new Map(classroomRows.map((row) => [row.id, row.status]))
  const progressByAssignmentAndStudent = new Map(progressRows.map((row) => [`${row.assignmentId}:${row.studentId}`, row]))
  return NextResponse.json({ assignments: rows.map((row) => {
    const historical = ['closed', 'archived'].includes(classroomStatusById.get(row.classroomId) ?? '')
    const roster = historical
      ? memberships.filter((membership) => membership.classroomId === row.classroomId && (membership.endedAt === null || membership.endedAt >= row.createdAt))
      : v2ReadEnabled
        ? memberships.filter((membership) => membership.classroomId === row.classroomId && membership.status === 'active' && membership.userStatus === 'active')
        : legacyMemberships.filter((membership) => membership.classroomId === row.classroomId)
    const students = [...new Map(roster.map((membership) => [membership.studentId, membership])).values()].map((membership) => {
      const progress = progressByAssignmentAndStudent.get(`${row.id}:${membership.studentId}`)
      return { id: membership.studentId, name: membership.name, percent: progress?.percent ?? 0, status: progress?.status ?? 'not_started' }
    })
    return { ...row, students, completedCount: students.filter((student) => student.status === 'completed').length }
  }) })
}

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('teacher')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ giáo viên được giao bài.' }, { status: auth.status })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Thông tin bài giao không hợp lệ.' }, { status: 400 })
  if (!isCoreLessonKey(parsed.data.shapeKey)) {
    return NextResponse.json({ error: 'Bài học không thuộc chương trình Khối 7–9.' }, { status: 400 })
  }
  const v2ReadEnabled = isManagementV2ReadEnabled()
  const currentYear = v2ReadEnabled ? await findCurrentAcademicYear() : null
  if (v2ReadEnabled && !currentYear) return NextResponse.json({ error: 'Cần có năm học hiện tại trước khi giao bài.' }, { status: 409 })
  const [ownedClassroom] = await db.select({ id: classrooms.id, gradeLevel: classrooms.gradeLevel }).from(classrooms)
    .where(and(eq(classrooms.id, parsed.data.classroomId), v2ReadEnabled ? eq(classrooms.currentTeacherId, auth.session.id) : eq(classrooms.teacherId, auth.session.id), eq(classrooms.status, 'active'), currentYear ? eq(classrooms.academicYearId, currentYear.id) : undefined)).limit(1)
  if (!ownedClassroom) return NextResponse.json({ error: 'Không tìm thấy lớp thuộc tài khoản này.' }, { status: 404 })
  const lesson = legacyCurriculumAdapter.getCoreLesson(parsed.data.shapeKey)
  if (!lesson || (ownedClassroom.gradeLevel !== null && lesson.band !== `grade-${ownedClassroom.gradeLevel}`)) {
    return NextResponse.json({ error: 'Bài học không thuộc khối của lớp.' }, { status: 400 })
  }
  const assignment = {
    id: crypto.randomUUID(), teacherId: auth.session.id, status: 'published', ...parsed.data,
    instructions: parsed.data.instructions || null, dueAt: parsed.data.dueAt || null,
  }
  await db.insert(assignments).values(assignment)
  return NextResponse.json({ assignment }, { status: 201 })
}
