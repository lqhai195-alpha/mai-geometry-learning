import { and, eq, inArray } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isManagementV2WriteEnabled } from '@/core/config/managementV2'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, classrooms, classroomStudents, learningUsers, studentProfiles, teacherProfiles } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'
import { canAccessManagement, canTransferStudent } from '@/modules/identity/domain/managementAuthorization'
import { endActiveStudentMembershipsDual } from '@/modules/management/infrastructure/managementV2Repository'

export const runtime = 'nodejs'
type Context = { params: Promise<{ studentId: string }> }

const schema = z.object({
  newTeacherId: z.string().uuid(),
  reason: z.string().trim().min(2).max(160),
})

export async function POST(request: Request, context: Context) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('admin')
  if (!auth.ok || !canAccessManagement(auth.session) || !canTransferStudent(auth.session)) {
    return NextResponse.json({ error: 'Chỉ quản trị viên được chuyển giáo viên phụ trách.' }, { status: 403 })
  }
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Thông tin chuyển giáo viên không hợp lệ.' }, { status: 400 })

  const rateLimit = await consumeRateLimit({
    key: `transfer-student:${auth.session.id}`,
    limit: 100,
    windowMs: 60 * 60 * 1000,
  })
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: 'Đã chuyển quá nhiều tài khoản. Vui lòng thử lại sau.' }, {
      status: 429,
      headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) },
    })
  }

  const { studentId } = await context.params
  const [student] = await db.select({
    id: learningUsers.id,
    teacherId: studentProfiles.teacherId,
  }).from(learningUsers)
    .innerJoin(studentProfiles, eq(studentProfiles.userId, learningUsers.id))
    .where(and(eq(learningUsers.id, studentId), eq(learningUsers.role, 'student')))
    .limit(1)
  if (!student) return NextResponse.json({ error: 'Không tìm thấy học sinh.' }, { status: 404 })
  if (student.teacherId === parsed.data.newTeacherId) {
    return NextResponse.json({ error: 'Học sinh đang thuộc giáo viên này.' }, { status: 409 })
  }

  const [teacher] = await db.select({
    id: learningUsers.id,
    name: learningUsers.name,
    teacherTitle: teacherProfiles.teacherTitle,
  }).from(learningUsers)
    .innerJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
    .where(and(
      eq(learningUsers.id, parsed.data.newTeacherId),
      eq(learningUsers.role, 'teacher'),
      eq(learningUsers.status, 'active'),
      eq(teacherProfiles.codeStatus, 'active'),
    )).limit(1)
  if (!teacher) return NextResponse.json({ error: 'Giáo viên mới không hợp lệ hoặc đã ngừng hoạt động.' }, { status: 400 })

  const updatedAt = Math.floor(Date.now() / 1000)
  let removedClassroomIds: string[] = []
  await db.transaction(async (tx) => {
    const memberships = await tx.select({
      id: classroomStudents.id,
      classroomId: classroomStudents.classroomId,
      classroomTeacherId: classrooms.teacherId,
    }).from(classroomStudents)
      .innerJoin(classrooms, eq(classrooms.id, classroomStudents.classroomId))
      .where(eq(classroomStudents.studentId, studentId))
    const membershipsToRemove = memberships.filter((membership) => membership.classroomTeacherId !== teacher.id)
    removedClassroomIds = membershipsToRemove.map((membership) => membership.classroomId)
    if (isManagementV2WriteEnabled()) {
      await endActiveStudentMembershipsDual(tx, {
        studentId,
        reason: 'transferred_teacher',
        endedAt: updatedAt,
      })
    } else if (membershipsToRemove.length > 0) {
      await tx.delete(classroomStudents).where(inArray(classroomStudents.id, membershipsToRemove.map((membership) => membership.id)))
    }
    await tx.update(studentProfiles).set({ teacherId: teacher.id, updatedAt })
      .where(eq(studentProfiles.userId, studentId))
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId: auth.session.id,
      targetUserId: studentId,
      action: 'student_teacher_transferred',
      metadata: JSON.stringify({
        oldTeacherId: student.teacherId,
        newTeacherId: teacher.id,
        reason: parsed.data.reason,
        removedClassroomIds,
      }),
    })
  })

  return NextResponse.json({
    transferred: true,
    teacher: {
      id: teacher.id,
      name: formatTeacherName(teacher.name, isTeacherTitle(teacher.teacherTitle) ? teacher.teacherTitle : null),
    },
    removedClassroomCount: removedClassroomIds.length,
  })
}
