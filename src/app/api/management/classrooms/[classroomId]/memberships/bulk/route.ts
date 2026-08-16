import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, classrooms } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { ManagementApplicationError } from '@/modules/management/application/errors'
import { assignStudentToClassroomDual } from '@/modules/management/infrastructure/managementV2Repository'

export const runtime = 'nodejs'
type Context = { params: Promise<{ classroomId: string }> }

const schema = z.object({ studentIds: z.array(z.string().uuid()).min(1).max(100) })

export async function POST(request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) {
    return NextResponse.json({ error: 'Tài khoản không có quyền xếp lớp.' }, { status: auth.ok ? 403 : auth.status })
  }
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Danh sách học sinh không hợp lệ.' }, { status: 400 })
  const { classroomId } = await context.params
  const [classroom] = await db.select({ id: classrooms.id, teacherId: classrooms.currentTeacherId })
    .from(classrooms)
    .where(and(eq(classrooms.id, classroomId), eq(classrooms.status, 'active')))
    .limit(1)
  if (!classroom || (auth.session.role === 'teacher' && classroom.teacherId !== auth.session.id)) {
    return NextResponse.json({ error: 'Không tìm thấy lớp trong phạm vi quản lý.' }, { status: 404 })
  }

  const succeeded: Array<{ studentId: string; alreadyMember: boolean }> = []
  const failed: Array<{ studentId: string; code: string; error: string }> = []
  for (const studentId of [...new Set(parsed.data.studentIds)]) {
    try {
      const result = await db.transaction(async (tx) => {
        const assigned = await assignStudentToClassroomDual(tx, {
          classroomId,
          studentId,
          actorId: auth.session.id,
          source: auth.session.role === 'admin' ? 'admin_assignment' : 'teacher_assignment',
          now: Math.floor(Date.now() / 1000),
        })
        await tx.insert(adminAuditEvents).values({
          id: crypto.randomUUID(),
          actorId: auth.session.id,
          targetUserId: studentId,
          resourceType: 'classroom_membership',
          resourceId: classroomId,
          action: 'student_assigned_to_classroom',
          metadata: JSON.stringify({ classroomId, actorRole: auth.session.role }),
        })
        return assigned
      })
      succeeded.push({ studentId, alreadyMember: result.alreadyMember })
    } catch (error) {
      failed.push({
        studentId,
        code: error instanceof ManagementApplicationError ? error.code : 'RESOURCE_CONFLICT',
        error: error instanceof Error ? error.message : 'Không thể xếp lớp.',
      })
    }
  }
  return NextResponse.json({ succeeded, failed }, { status: failed.length > 0 ? 207 : 200 })
}
