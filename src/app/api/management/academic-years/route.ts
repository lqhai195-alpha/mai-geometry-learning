import { desc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db, isDbConfigured } from '@/db/client'
import { academicYears, adminAuditEvents } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { canAccessManagement } from '@/modules/identity/domain/managementAuthorization'
import { ManagementInvariantError } from '@/modules/management/domain/invariants'

export const runtime = 'nodejs'

const createSchema = z.object({
  label: z.string().trim().regex(/^\d{4}-\d{4}$/),
  startAt: z.number().int().positive(),
  endAt: z.number().int().positive(),
  status: z.enum(['planning', 'active']).default('planning'),
}).refine((value) => value.endAt > value.startAt, { path: ['endAt'] })

export async function GET() {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !canAccessManagement(auth.session)) {
    return NextResponse.json({ error: 'Tài khoản không có quyền xem năm học.' }, { status: auth.ok ? 403 : auth.status })
  }
  const years = await db.select().from(academicYears).orderBy(desc(academicYears.startAt))
  return NextResponse.json({
    academicYears: years.map((year) => ({ ...year, registrationOpen: Boolean(year.registrationOpen) })),
  })
}

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('admin')
  if (!auth.ok || auth.session.role !== 'admin') {
    return NextResponse.json({ error: 'Chỉ quản trị viên được tạo năm học.' }, { status: auth.ok ? 403 : auth.status })
  }
  const parsed = createSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Thông tin năm học không hợp lệ.' }, { status: 400 })
  const now = Math.floor(Date.now() / 1000)
  const year = {
    id: crypto.randomUUID(),
    ...parsed.data,
    registrationOpen: 0,
    createdBy: auth.session.id,
    createdAt: now,
    updatedAt: now,
  }
  try {
    await db.transaction(async (tx) => {
      if (year.status === 'active') {
        const [activeYear] = await tx.select({ id: academicYears.id }).from(academicYears)
          .where(eq(academicYears.status, 'active')).limit(1)
        if (activeYear) throw new ManagementInvariantError('REGISTRATION_YEAR_CONFLICT', 'Hãy kết thúc năm học đang hoạt động trước khi tạo năm mới ở trạng thái hoạt động.')
      }
      await tx.insert(academicYears).values(year)
      await tx.insert(adminAuditEvents).values({
        id: crypto.randomUUID(),
        actorId: auth.session.id,
        resourceType: 'academic_year',
        resourceId: year.id,
        action: 'academic_year_created',
        metadata: JSON.stringify({ label: year.label, status: year.status }),
      })
    })
  } catch (error) {
    if (error instanceof ManagementInvariantError) return NextResponse.json({ error: error.message }, { status: 409 })
    return NextResponse.json({ error: 'Năm học này đã tồn tại.' }, { status: 409 })
  }
  return NextResponse.json({ academicYear: { ...year, registrationOpen: false } }, { status: 201 })
}
