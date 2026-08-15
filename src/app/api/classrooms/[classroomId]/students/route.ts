import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db, isDbConfigured } from '@/db/client'
import { classroomStudents, classrooms, learningUsers } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'

export const runtime = 'nodejs'
type Ctx = { params: Promise<{ classroomId: string }> }
const schema = z.object({ username: z.string().trim().toLowerCase().min(3).max(32) })

export async function POST(request: Request, ctx: Ctx) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('teacher')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ giáo viên được thêm học sinh.' }, { status: auth.status })
  const { classroomId } = await ctx.params
  const [ownedClassroom] = await db.select({ id: classrooms.id }).from(classrooms)
    .where(and(eq(classrooms.id, classroomId), eq(classrooms.teacherId, auth.session.id))).limit(1)
  if (!ownedClassroom) return NextResponse.json({ error: 'Không tìm thấy lớp thuộc tài khoản này.' }, { status: 404 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Tên đăng nhập học sinh không hợp lệ.' }, { status: 400 })
  const [student] = await db.select({ id: learningUsers.id, name: learningUsers.name, role: learningUsers.role })
    .from(learningUsers).where(eq(learningUsers.username, parsed.data.username)).limit(1)
  if (!student || student.role !== 'student') {
    return NextResponse.json({ error: 'Không tìm thấy tài khoản học sinh.' }, { status: 404 })
  }
  const [existing] = await db.select({ id: classroomStudents.id }).from(classroomStudents)
    .where(and(eq(classroomStudents.classroomId, classroomId), eq(classroomStudents.studentId, student.id))).limit(1)
  if (existing) return NextResponse.json({ student, alreadyMember: true })
  await db.insert(classroomStudents).values({ id: crypto.randomUUID(), classroomId, studentId: student.id })
  return NextResponse.json({ student }, { status: 201 })
}
