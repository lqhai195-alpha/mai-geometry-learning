import { NextResponse } from 'next/server'
import { and, desc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db, isDbConfigured } from '@/db/client'
import { assignments, classrooms } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { isCoreLessonKey } from '@/modules/curriculum/domain/lesson'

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
  return NextResponse.json({ assignments: rows })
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
  const [ownedClassroom] = await db.select({ id: classrooms.id }).from(classrooms)
    .where(and(eq(classrooms.id, parsed.data.classroomId), eq(classrooms.teacherId, auth.session.id))).limit(1)
  if (!ownedClassroom) return NextResponse.json({ error: 'Không tìm thấy lớp thuộc tài khoản này.' }, { status: 404 })
  const assignment = {
    id: crypto.randomUUID(), teacherId: auth.session.id, status: 'published', ...parsed.data,
    instructions: parsed.data.instructions || null, dueAt: parsed.data.dueAt || null,
  }
  await db.insert(assignments).values(assignment)
  return NextResponse.json({ assignment }, { status: 201 })
}
