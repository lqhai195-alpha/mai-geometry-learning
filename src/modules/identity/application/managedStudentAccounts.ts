import { and, eq, exists } from 'drizzle-orm'
import { isManagementV2WriteEnabled } from '@/core/config/managementV2'
import { db } from '@/db/client'
import { adminAuditEvents, classrooms, learningUsers, studentProfiles, teacherProfiles } from '@/db/schema'
import { generateTemporaryPassword } from '@/lib/studentAccount'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'
import { assignStudentToClassroomDual, findCurrentAcademicYear, findRegistrationYear } from '@/modules/management/infrastructure/managementV2Repository'
import { ManagementApplicationError } from '@/modules/management/application/errors'
import { findLearningUserByUsername } from '../infrastructure/learningUserRepository'
import { hashPassword } from '../infrastructure/password'
import { ManagedAccountError } from './managedAccountError'

export type CreateManagedStudentInput = {
  name: string
  username: string
  teacherId: string
  classroomId?: string | null
}

export async function createManagedStudentAccount(actorId: string, data: CreateManagedStudentInput) {
  if (await findLearningUserByUsername(data.username)) throw new ManagedAccountError(409, 'Tên đăng nhập này đã tồn tại.')
  const [teacher] = await db.select({
    id: learningUsers.id,
    name: learningUsers.name,
    teacherTitle: teacherProfiles.teacherTitle,
  }).from(learningUsers)
    .innerJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
    .where(and(
      eq(learningUsers.id, data.teacherId),
      eq(learningUsers.role, 'teacher'),
      eq(learningUsers.status, 'active'),
      eq(teacherProfiles.codeStatus, 'active'),
    )).limit(1)
  if (!teacher) throw new ManagedAccountError(400, 'Giáo viên phụ trách không hợp lệ.')
  if (data.classroomId && !isManagementV2WriteEnabled()) {
    throw new ManagementApplicationError('CLASSROOM_UNAVAILABLE', 409, 'Chưa thể xếp lớp khi dữ liệu năm học chưa được bật.')
  }

  const temporaryPassword = generateTemporaryPassword()
  const expiresAt = Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60
  const student = {
    id: crypto.randomUUID(),
    name: data.name.replace(/\s+/g, ' '),
    username: data.username,
    email: `${data.username}@student.local.invalid`,
    passwordHash: hashPassword(temporaryPassword),
    role: 'student' as const,
    status: 'active',
    passwordVersion: 1,
    mustChangePassword: 1,
    temporaryPasswordExpiresAt: expiresAt,
  }

  await db.transaction(async (tx) => {
    await tx.insert(learningUsers).values(student)
    await tx.insert(studentProfiles).values({ userId: student.id, teacherId: teacher.id })
    if (isManagementV2WriteEnabled() && data.classroomId) {
      const [currentYear, targetClassroom] = await Promise.all([
        findRegistrationYear(tx).then((year) => year ?? findCurrentAcademicYear(tx)),
        tx.select({ academicYearId: classrooms.academicYearId }).from(classrooms).where(eq(classrooms.id, data.classroomId)).limit(1),
      ])
      if (!currentYear || targetClassroom[0]?.academicYearId !== currentYear.id) {
        throw new ManagementApplicationError('CLASSROOM_YEAR_INVALID', 409, 'Chỉ có thể xếp học sinh vào lớp của năm học hiện tại.')
      }
      await assignStudentToClassroomDual(tx, {
        classroomId: data.classroomId,
        studentId: student.id,
        actorId,
        source: actorId === teacher.id ? 'teacher_assignment' : 'admin_assignment',
        now: Math.floor(Date.now() / 1000),
      })
    }
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId,
      targetUserId: student.id,
      action: 'student_account_created',
      metadata: JSON.stringify({ teacherId: teacher.id, expiresAt }),
    })
  })

  return {
    student: {
      id: student.id,
      name: student.name,
      username: student.username,
      teacherId: teacher.id,
      teacherName: formatTeacherName(teacher.name, isTeacherTitle(teacher.teacherTitle) ? teacher.teacherTitle : null),
      classroomId: data.classroomId ?? null,
    },
    temporaryPassword,
    expiresAt,
  }
}

export async function updateManagedStudentAccount(actorId: string, studentId: string, data: { name: string; username: string }, scopeTeacherId?: string) {
  const [target] = await db.select({ id: learningUsers.id }).from(learningUsers)
    .where(and(eq(learningUsers.id, studentId), eq(learningUsers.role, 'student'))).limit(1)
  if (!target) throw new ManagedAccountError(404, 'Không tìm thấy học sinh.')
  const duplicate = await findLearningUserByUsername(data.username)
  if (duplicate && duplicate.id !== studentId) throw new ManagedAccountError(409, 'Tên đăng nhập này đã tồn tại.')
  const normalizedName = data.name.replace(/\s+/g, ' ')
  await db.transaction(async (tx) => {
    const updated = await tx.update(learningUsers).set({
      name: normalizedName,
      username: data.username,
      email: `${data.username}@student.local.invalid`,
    }).where(and(
      eq(learningUsers.id, studentId),
      scopeTeacherId ? exists(tx.select({ id: studentProfiles.userId }).from(studentProfiles)
        .where(and(eq(studentProfiles.userId, studentId), eq(studentProfiles.teacherId, scopeTeacherId)))) : undefined,
    ))
    if (updated.rowsAffected === 0) throw new ManagedAccountError(404, 'Không tìm thấy học sinh.')
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId,
      targetUserId: studentId,
      action: 'student_account_updated',
      metadata: JSON.stringify({ username: data.username }),
    })
  })
  return { id: studentId, name: normalizedName, username: data.username }
}
