import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { isManagementV2ReadEnabled, isManagementV2WriteEnabled } from '@/core/config/managementV2'
import { db, isDbConfigured } from '@/db/client'
import { classroomStudents, classrooms, learningUsers, studentProfiles } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { assignStudentToClassroomDual } from '@/modules/management/infrastructure/managementV2Repository'

export const runtime = 'nodejs'
type Ctx = { params: Promise<{ classroomId: string }> }
const schema = z.object({ username: z.string().trim().toLowerCase().min(3).max(32) })

export async function POST(request: Request, ctx: Ctx) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('teacher')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ giáo viên được thêm học sinh.' }, { status: auth.status })
  const { classroomId } = await ctx.params
  const [ownedClassroom] = await db.select({ id: classrooms.id }).from(classrooms)
    .where(and(
      eq(classrooms.id, classroomId),
      eq(isManagementV2ReadEnabled() ? classrooms.currentTeacherId : classrooms.teacherId, auth.session.id),
      eq(classrooms.status, 'active'),
    )).limit(1)
  if (!ownedClassroom) return NextResponse.json({ error: 'Không tìm thấy lớp thuộc tài khoản này.' }, { status: 404 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Tên đăng nhập học sinh không hợp lệ.' }, { status: 400 })
  const [student] = await db.select({ id: learningUsers.id, name: learningUsers.name, role: learningUsers.role })
    .from(learningUsers)
    .innerJoin(studentProfiles, eq(studentProfiles.userId, learningUsers.id))
    .where(and(
      eq(learningUsers.username, parsed.data.username),
      eq(learningUsers.role, 'student'),
      eq(learningUsers.status, 'active'),
      eq(studentProfiles.teacherId, auth.session.id),
    )).limit(1)
  if (!student) {
    return NextResponse.json({ error: 'Không tìm thấy học sinh đang thuộc phạm vi quản lý của giáo viên.' }, { status: 404 })
  }
  if (isManagementV2WriteEnabled()) {
    const assigned = await db.transaction(async (tx) => {
      return assignStudentToClassroomDual(tx, {
        classroomId,
        studentId: student.id,
        actorId: auth.session.id,
        source: 'teacher_assignment',
        now: Math.floor(Date.now() / 1000),
      })
    })
    return NextResponse.json({ student, alreadyMember: assigned.alreadyMember }, { status: assigned.alreadyMember ? 200 : 201 })
  } else {
    const [existing] = await db.select({ id: classroomStudents.id }).from(classroomStudents)
      .where(and(eq(classroomStudents.classroomId, classroomId), eq(classroomStudents.studentId, student.id))).limit(1)
    if (existing) return NextResponse.json({ student, alreadyMember: true })
    await db.insert(classroomStudents).values({ id: crypto.randomUUID(), classroomId, studentId: student.id })
  }
  return NextResponse.json({ student }, { status: 201 })
}
