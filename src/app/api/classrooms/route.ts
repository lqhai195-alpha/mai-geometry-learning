import { NextResponse } from 'next/server'
import { desc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/db/client'
import { classrooms } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'

export const runtime = 'nodejs'

const createSchema = z.object({ name: z.string().trim().min(2).max(120) })

export async function GET() {
  if (!db) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('teacher')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ giáo viên được quản lý lớp.' }, { status: auth.status })
  const rows = await db.select().from(classrooms)
    .where(eq(classrooms.teacherId, auth.session.id)).orderBy(desc(classrooms.createdAt))
  return NextResponse.json({ classrooms: rows })
}

export async function POST(request: Request) {
  if (!db) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('teacher')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ giáo viên được tạo lớp.' }, { status: auth.status })
  const parsed = createSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Tên lớp không hợp lệ.' }, { status: 400 })
  const classroom = { id: crypto.randomUUID(), teacherId: auth.session.id, name: parsed.data.name, status: 'active' }
  await db.insert(classrooms).values(classroom)
  return NextResponse.json({ classroom }, { status: 201 })
}
