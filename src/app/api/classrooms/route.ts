import { NextResponse } from 'next/server'
import { desc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db, isDbConfigured } from '@/db/client'
import { classrooms } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { generateClassJoinCode } from '@/lib/studentAccount'

export const runtime = 'nodejs'

const createSchema = z.object({ name: z.string().trim().min(2).max(120) })

export async function GET() {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || (auth.session.role !== 'teacher' && auth.session.role !== 'admin')) {
    return NextResponse.json({ error: 'Chỉ admin hoặc giáo viên được quản lý lớp.' }, { status: auth.status })
  }
  const rows = await db.select().from(classrooms)
    .where(eq(classrooms.teacherId, auth.session.id)).orderBy(desc(classrooms.createdAt))
  return NextResponse.json({ classrooms: rows })
}

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || (auth.session.role !== 'teacher' && auth.session.role !== 'admin')) {
    return NextResponse.json({ error: 'Chỉ admin hoặc giáo viên được tạo lớp.' }, { status: auth.status })
  }
  const parsed = createSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Tên lớp không hợp lệ.' }, { status: 400 })

  let joinCode = ''
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = generateClassJoinCode()
    const [existing] = await db.select({ id: classrooms.id }).from(classrooms)
      .where(eq(classrooms.joinCode, candidate)).limit(1)
    if (!existing) {
      joinCode = candidate
      break
    }
  }
  if (!joinCode) return NextResponse.json({ error: 'Chưa tạo được mã lớp an toàn.' }, { status: 503 })

  const classroom = {
    id: crypto.randomUUID(),
    teacherId: auth.session.id,
    name: parsed.data.name,
    joinCode,
    status: 'active',
  }
  await db.insert(classrooms).values(classroom)
  return NextResponse.json({ classroom }, { status: 201 })
}
