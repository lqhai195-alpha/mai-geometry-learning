import { and, eq, gt, inArray } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db, isDbConfigured } from '@/db/client'
import { academicYears, adminAuditEvents, classroomExams, classrooms } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { assertCanOpenRegistrationYear, ManagementInvariantError } from '@/modules/management/domain/invariants'

export const runtime = 'nodejs'
type Context = { params: Promise<{ yearId: string }> }

const updateSchema = z.object({
  status: z.enum(['planning', 'active', 'closed', 'archived']).optional(),
  registrationOpen: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0)

export async function PATCH(request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('admin')
  if (!auth.ok || auth.session.role !== 'admin') {
    return NextResponse.json({ error: 'Chỉ quản trị viên được cập nhật năm học.' }, { status: auth.ok ? 403 : auth.status })
  }
  const parsed = updateSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Trạng thái năm học không hợp lệ.' }, { status: 400 })
  const { yearId } = await context.params
  const now = Math.floor(Date.now() / 1000)
  try {
    const result = await db.transaction(async (tx) => {
      const years = await tx.select().from(academicYears)
      const current = years.find((year) => year.id === yearId)
      if (!current) return null
      const nextStatus = parsed.data.status ?? current.status
      const transitions: Record<string, string[]> = {
        planning: ['planning', 'active', 'archived'], active: ['active', 'closed'],
        closed: ['closed', 'archived'], archived: ['archived'],
      }
      if (!transitions[current.status]?.includes(nextStatus)) {
        throw new ManagementInvariantError('REGISTRATION_YEAR_INVALID_STATUS', 'Năm học chỉ được chuyển theo thứ tự chuẩn bị → hoạt động → kết thúc → lưu trữ.')
      }
      const registrationOpen = ['closed', 'archived'].includes(nextStatus)
        ? false : (parsed.data.registrationOpen ?? Boolean(current.registrationOpen))
      if (registrationOpen) {
        assertCanOpenRegistrationYear(
          years.map((year) => ({ id: year.id, status: year.status as 'planning' | 'active' | 'closed' | 'archived', registrationOpen: Boolean(year.registrationOpen) })), yearId,
        )
      }
      if (nextStatus === 'active' && current.status !== 'active' && years.some((year) => year.id !== yearId && year.status === 'active')) {
        throw new ManagementInvariantError('REGISTRATION_YEAR_CONFLICT', 'Hãy kết thúc năm học đang hoạt động trước khi kích hoạt năm mới.')
      }
      if (['closed', 'archived'].includes(nextStatus) && current.status !== nextStatus) {
        const [unfinishedClassroom] = await tx.select({ id: classrooms.id }).from(classrooms)
          .where(and(eq(classrooms.academicYearId, yearId), inArray(classrooms.status, ['planning', 'active']))).limit(1)
        if (unfinishedClassroom) throw new ManagementInvariantError('REGISTRATION_YEAR_INVALID_STATUS', 'Hãy kết thúc hoặc lưu trữ tất cả lớp trước khi kết thúc năm học.')
        const [unfinishedExam] = await tx.select({ id: classroomExams.id }).from(classroomExams)
          .innerJoin(classrooms, eq(classrooms.id, classroomExams.classroomId))
          .where(and(eq(classrooms.academicYearId, yearId), inArray(classroomExams.status, ['scheduled', 'open']), gt(classroomExams.closeAt, now))).limit(1)
        if (unfinishedExam) throw new ManagementInvariantError('REGISTRATION_YEAR_INVALID_STATUS', 'Năm học còn bài kiểm tra chưa kết thúc.')
      }
      await tx.update(academicYears).set({
        status: nextStatus, registrationOpen: registrationOpen ? 1 : 0,
        updatedAt: now, closedAt: nextStatus === 'closed' && current.status !== 'closed' ? now : current.closedAt,
      }).where(eq(academicYears.id, yearId))
      await tx.insert(adminAuditEvents).values({
        id: crypto.randomUUID(), actorId: auth.session.id, resourceType: 'academic_year',
        resourceId: yearId, action: 'academic_year_updated',
        metadata: JSON.stringify({ status: nextStatus, registrationOpen }),
      })
      return { ...current, status: nextStatus, registrationOpen, updatedAt: now }
    })
    if (!result) return NextResponse.json({ error: 'Không tìm thấy năm học.' }, { status: 404 })
    return NextResponse.json({ academicYear: result })
  } catch (error) {
    if (error instanceof ManagementInvariantError) return NextResponse.json({ error: error.message }, { status: 409 })
    throw error
  }
}
