import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, classrooms, learningUsers, studentProfiles } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { canManageStudent } from '@/modules/identity/domain/managementAuthorization'
import { ManagementApplicationError } from '@/modules/management/application/errors'
import { moveStudentToClassroomDual } from '@/modules/management/infrastructure/managementV2Repository'

export const runtime = 'nodejs'
type Context = { params: Promise<{ studentId: string }> }
const schema = z.object({ classroomId: z.string().uuid() })

export async function POST(request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) {
    return NextResponse.json({ error: 'Tài khoản không có quyền chuyển lớp.' }, { status: auth.ok ? 403 : auth.status })
  }
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Lớp đích không hợp lệ.' }, { status: 400 })
  const { studentId } = await context.params
  const [student] = await db.select({
    id: learningUsers.id,
    teacherId: studentProfiles.teacherId,
  }).from(learningUsers)
    .innerJoin(studentProfiles, eq(studentProfiles.userId, learningUsers.id))
    .where(and(eq(learningUsers.id, studentId), eq(learningUsers.role, 'student')))
    .limit(1)
  if (!student) return NextResponse.json({ error: 'Không tìm thấy học sinh.' }, { status: 404 })
  if (!canManageStudent(auth.session, student.teacherId)) {
    return NextResponse.json({ error: 'Học sinh không thuộc phạm vi quản lý.' }, { status: 404 })
  }
  const [targetClassroom] = await db.select({ teacherId: classrooms.currentTeacherId })
    .from(classrooms)
    .where(and(eq(classrooms.id, parsed.data.classroomId), eq(classrooms.status, 'active')))
    .limit(1)
  if (!targetClassroom || targetClassroom.teacherId !== student.teacherId) {
    return NextResponse.json({ error: 'Lớp đích không thuộc giáo viên phụ trách.' }, { status: 409 })
  }

  try {
    const now = Math.floor(Date.now() / 1000)
    await db.transaction(async (tx) => {
      await moveStudentToClassroomDual(tx, { classroomId: parsed.data.classroomId, studentId, actorId: auth.session.id, now })
      await tx.insert(adminAuditEvents).values({
        id: crypto.randomUUID(),
        actorId: auth.session.id,
        targetUserId: studentId,
        resourceType: 'classroom_membership',
        resourceId: parsed.data.classroomId,
        action: 'student_moved_classroom',
        metadata: JSON.stringify({ classroomId: parsed.data.classroomId }),
      })
    })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Không thể chuyển lớp.' }, {
      status: error instanceof ManagementApplicationError ? error.status : 409,
    })
  }
  return NextResponse.json({ moved: true, classroomId: parsed.data.classroomId })
}
