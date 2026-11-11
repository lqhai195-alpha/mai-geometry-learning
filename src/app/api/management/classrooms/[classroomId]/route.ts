import { and, eq, isNull, lte, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db, isDbConfigured } from '@/db/client'
import { academicYears, adminAuditEvents, classroomMemberships, classroomReportingSnapshots, classrooms, classroomTeacherAssignments, learningUsers, studentSubmissions } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { ManagementApplicationError } from '@/modules/management/application/errors'
import { assertClassroomCanClose, snapshotClassroomAtClose } from '@/modules/management/infrastructure/classroomClosure'
import { endClassroomMembershipsDual, normalizeClassroomName } from '@/modules/management/infrastructure/managementV2Repository'

export const runtime = 'nodejs'
type Context = { params: Promise<{ classroomId: string }> }

const updateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  gradeLevel: z.union([z.literal(7), z.literal(8), z.literal(9)]).optional(),
  enrollmentOpen: z.boolean().optional(),
  status: z.enum(['planning', 'active', 'closed', 'archived']).optional(),
}).refine((value) => Object.keys(value).length > 0)

async function scopedClassroom(classroomId: string, actor: { id: string; role: string }) {
  const [classroom] = await db.select().from(classrooms).where(eq(classrooms.id, classroomId)).limit(1)
  if (!classroom || classroom.previousStatus === 'discarded' || (actor.role === 'teacher' && classroom.currentTeacherId !== actor.id)) return null
  return classroom
}

export async function GET(_request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) {
    return NextResponse.json({ error: 'Tài khoản không có quyền xem lớp.' }, { status: auth.ok ? 403 : auth.status })
  }
  const { classroomId } = await context.params
  const classroom = await scopedClassroom(classroomId, auth.session)
  if (!classroom) return NextResponse.json({ error: 'Không tìm thấy lớp.' }, { status: 404 })
  const students = await db.select({
    id: learningUsers.id,
    name: learningUsers.name,
    username: learningUsers.username,
    status: learningUsers.status,
    joinedAt: classroomMemberships.joinedAt,
    submissionCount: sql<number>`count(distinct ${studentSubmissions.id})`,
    averageScore10: sql<number | null>`avg(case when ${studentSubmissions.total} > 0 then ${studentSubmissions.score} * 10.0 / ${studentSubmissions.total} end)`,
  }).from(classroomMemberships)
    .innerJoin(learningUsers, eq(learningUsers.id, classroomMemberships.studentId))
    .leftJoin(studentSubmissions, and(
      eq(studentSubmissions.studentId, classroomMemberships.studentId),
      eq(studentSubmissions.classroomIdAtSubmission, classroomId),
      ...((classroom.closedAt ?? classroom.archivedAt) ? [lte(studentSubmissions.createdAt, (classroom.closedAt ?? classroom.archivedAt)!)] : []),
    ))
    .where(and(
      eq(classroomMemberships.classroomId, classroomId),
      ...(classroom.status === 'active' ? [eq(classroomMemberships.status, 'active')] : []),
      eq(classroomMemberships.isPrimary, 1),
    ))
    .groupBy(learningUsers.id)
    .orderBy(learningUsers.name)
  const [snapshot] = await db.select().from(classroomReportingSnapshots)
    .where(eq(classroomReportingSnapshots.classroomId, classroomId)).limit(1)
  return NextResponse.json({
    classroom: { ...classroom, enrollmentOpen: Boolean(classroom.enrollmentOpen) },
    snapshot: snapshot ?? null,
    students: students.map((student) => ({
      ...student,
      averageScore10: student.averageScore10 === null ? null : Math.round(student.averageScore10 * 10) / 10,
    })),
  })
}

export async function PATCH(request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) {
    return NextResponse.json({ error: 'Tài khoản không có quyền sửa lớp.' }, { status: auth.ok ? 403 : auth.status })
  }
  const parsed = updateSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Thông tin lớp không hợp lệ.' }, { status: 400 })
  const { classroomId } = await context.params
  const classroom = await scopedClassroom(classroomId, auth.session)
  if (!classroom) return NextResponse.json({ error: 'Không tìm thấy lớp.' }, { status: 404 })
  if (['closed', 'archived'].includes(classroom.status) && parsed.data.status === 'active') {
    return NextResponse.json({ error: 'Không thể mở lại lớp đã đóng bằng thao tác này.' }, { status: 409 })
  }
  const nextStatus = parsed.data.status ?? classroom.status
  const transitions: Record<string, string[]> = {
    planning: ['planning', 'active', 'closed', 'archived'],
    active: ['active', 'closed', 'archived'], closed: ['closed', 'archived'], archived: ['archived'],
  }
  if (!transitions[classroom.status]?.includes(nextStatus)) {
    return NextResponse.json({ error: 'Không thể chuyển lớp về trạng thái trước đó.' }, { status: 409 })
  }
  const now = Math.floor(Date.now() / 1000)
  try {
    await db.transaction(async (tx) => {
      if (nextStatus === 'active' && classroom.status !== 'active') {
        const [year] = await tx.select({ status: academicYears.status }).from(academicYears)
          .where(eq(academicYears.id, classroom.academicYearId!)).limit(1)
        if (!year || !['planning', 'active'].includes(year.status)) {
          throw new ManagementApplicationError('CLASSROOM_YEAR_INVALID', 409, 'Năm học đã kết thúc nên không thể kích hoạt lớp.')
        }
      }
      if (['closed', 'archived'].includes(nextStatus) && ['planning', 'active'].includes(classroom.status)) {
        await assertClassroomCanClose(tx, classroomId, now)
        await snapshotClassroomAtClose(tx, classroomId, now)
      }
      if (nextStatus === 'closed' && classroom.status !== 'closed') {
        await endClassroomMembershipsDual(tx, { classroomId, reason: 'classroom_closed', endedAt: now })
      }
      if (nextStatus === 'archived' && classroom.status !== 'archived') {
        await endClassroomMembershipsDual(tx, { classroomId, reason: 'classroom_closed', endedAt: now })
        await tx.update(classroomTeacherAssignments).set({ endedAt: now })
          .where(and(
            eq(classroomTeacherAssignments.classroomId, classroomId),
            eq(classroomTeacherAssignments.teacherId, classroom.currentTeacherId ?? classroom.teacherId),
            isNull(classroomTeacherAssignments.endedAt),
          ))
      }
      await tx.update(classrooms).set({
        name: parsed.data.name ?? classroom.name,
        normalizedName: parsed.data.name ? normalizeClassroomName(parsed.data.name) : classroom.normalizedName,
        gradeLevel: parsed.data.gradeLevel ?? classroom.gradeLevel,
        status: nextStatus,
        enrollmentOpen: nextStatus === 'active'
          ? (parsed.data.enrollmentOpen ?? Boolean(classroom.enrollmentOpen) ? 1 : 0)
          : 0,
        previousStatus: nextStatus === 'archived' ? classroom.status : classroom.previousStatus,
        updatedAt: now,
        closedAt: nextStatus === 'closed' && classroom.status !== 'closed' ? now : classroom.closedAt,
        archivedAt: nextStatus === 'archived' && classroom.status !== 'archived' ? now : classroom.archivedAt,
      }).where(eq(classrooms.id, classroomId))
      await tx.insert(adminAuditEvents).values({
        id: crypto.randomUUID(),
        actorId: auth.session.id,
        resourceType: 'classroom',
        resourceId: classroomId,
        action: 'classroom_updated',
        metadata: JSON.stringify({ status: nextStatus, gradeLevel: parsed.data.gradeLevel, enrollmentOpen: parsed.data.enrollmentOpen }),
      })
    })
  } catch (error) {
    if (error instanceof ManagementApplicationError) return NextResponse.json({ error: error.message }, { status: error.status })
    if (error instanceof Error && /UNIQUE constraint failed|SQLITE_CONSTRAINT_UNIQUE/.test(error.message)) {
      return NextResponse.json({ error: 'Tên lớp đã tồn tại trong năm học này.' }, { status: 409 })
    }
    throw error
  }
  return NextResponse.json({ updated: true, classroomId, status: nextStatus })
}
