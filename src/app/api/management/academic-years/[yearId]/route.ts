import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db, isDbConfigured } from '@/db/client'
import { academicYears, adminAuditEvents } from '@/db/schema'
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
  const years = await db.select().from(academicYears)
  const current = years.find((year) => year.id === yearId)
  if (!current) return NextResponse.json({ error: 'Không tìm thấy năm học.' }, { status: 404 })
  const nextStatus = parsed.data.status ?? current.status
  const registrationOpen = parsed.data.registrationOpen ?? Boolean(current.registrationOpen)
  if (registrationOpen) {
    try {
      assertCanOpenRegistrationYear(
        years.map((year) => ({ id: year.id, status: year.status as 'planning' | 'active' | 'closed' | 'archived', registrationOpen: Boolean(year.registrationOpen) })),
        yearId,
      )
      if (!['planning', 'active'].includes(nextStatus)) throw new ManagementInvariantError('REGISTRATION_YEAR_INVALID_STATUS', 'Trạng thái năm học không cho phép mở đăng ký.')
    } catch (error) {
      return NextResponse.json({ error: error instanceof Error ? error.message : 'Không thể mở đăng ký.' }, { status: 409 })
    }
  }
  const now = Math.floor(Date.now() / 1000)
  await db.transaction(async (tx) => {
    await tx.update(academicYears).set({
      status: nextStatus,
      registrationOpen: registrationOpen ? 1 : 0,
      updatedAt: now,
      closedAt: nextStatus === 'closed' ? now : current.closedAt,
    }).where(eq(academicYears.id, yearId))
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId: auth.session.id,
      resourceType: 'academic_year',
      resourceId: yearId,
      action: 'academic_year_updated',
      metadata: JSON.stringify({ status: nextStatus, registrationOpen }),
    })
  })
  return NextResponse.json({ academicYear: { ...current, status: nextStatus, registrationOpen, updatedAt: now } })
}
