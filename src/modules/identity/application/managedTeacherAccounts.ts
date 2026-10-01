import { and, eq } from 'drizzle-orm'
import { db } from '@/db/client'
import { adminAuditEvents, learningUsers, teacherInvites, teacherProfiles } from '@/db/schema'
import { generateTeacherCode, generateTemporaryPassword } from '@/lib/studentAccount'
import { formatTeacherName, normalizeTeacherName, type TeacherTitle } from '@/lib/teacherIdentity'
import { formatVietnamMobileNumber, normalizeVietnamMobileNumber } from '@/lib/vietnamPhone'
import { createTeacherInvite, isLegacyTeacherCodeEnabled } from '../infrastructure/teacherInvite'
import { findLearningUserByUsername } from '../infrastructure/learningUserRepository'
import { hashPassword } from '../infrastructure/password'
import { ManagedAccountError } from './managedAccountError'

export type ManagedTeacherInput = {
  name: string
  username: string
  teacherTitle: TeacherTitle
  phoneNumber: string
}

async function createUniqueTeacherCode(): Promise<string | null> {
  for (let attempt = 0; attempt < 64; attempt += 1) {
    const code = generateTeacherCode()
    const [existing] = await db.select({ userId: teacherProfiles.userId })
      .from(teacherProfiles).where(eq(teacherProfiles.teacherCode, code)).limit(1)
    if (!existing) return code
  }
  return null
}

function normalizedTeacherDetails(data: ManagedTeacherInput) {
  const name = normalizeTeacherName(data.name)
  if (name.length < 2) throw new ManagedAccountError(400, 'Họ tên giáo viên không hợp lệ.')
  const phoneNumber = normalizeVietnamMobileNumber(data.phoneNumber)
  if (!phoneNumber) throw new ManagedAccountError(400, 'Số liên hệ phải là số di động Việt Nam hợp lệ.')
  return { name, phoneNumber }
}

export async function createManagedTeacherAccount(actorId: string, data: ManagedTeacherInput) {
  if (await findLearningUserByUsername(data.username)) throw new ManagedAccountError(409, 'Tên đăng nhập này đã tồn tại.')
  const { name, phoneNumber } = normalizedTeacherDetails(data)
  const teacherCode = await createUniqueTeacherCode()
  if (!teacherCode) throw new ManagedAccountError(503, 'Chưa tạo được mã giáo viên an toàn.')
  const temporaryPassword = generateTemporaryPassword()
  const now = Math.floor(Date.now() / 1000)
  const expiresAt = now + 24 * 60 * 60
  const teacher = {
    id: crypto.randomUUID(),
    name,
    username: data.username,
    email: `${data.username}@teacher.local.invalid`,
    passwordHash: hashPassword(temporaryPassword),
    role: 'teacher' as const,
    status: 'active',
    passwordVersion: 1,
    mustChangePassword: 1,
    temporaryPasswordExpiresAt: expiresAt,
    phoneNumber,
  }
  const teacherInvite = createTeacherInvite({ teacherId: teacher.id, createdBy: actorId, maxUses: 100, now })

  await db.transaction(async (tx) => {
    await tx.insert(learningUsers).values(teacher)
    await tx.insert(teacherProfiles).values({ userId: teacher.id, teacherCode, teacherTitle: data.teacherTitle })
    await tx.insert(teacherInvites).values(teacherInvite.record)
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId,
      targetUserId: teacher.id,
      action: 'teacher_account_created',
      metadata: JSON.stringify({
        teacherTitle: data.teacherTitle,
        temporaryPasswordExpiresAt: expiresAt,
        inviteId: teacherInvite.record.id,
        inviteExpiresAt: teacherInvite.record.expiresAt,
        inviteMaxUses: teacherInvite.record.maxUses,
      }),
    })
  })

  return {
    teacher: {
      id: teacher.id,
      name: formatTeacherName(teacher.name, data.teacherTitle),
      username: teacher.username,
      teacherCode: isLegacyTeacherCodeEnabled() ? teacherCode : null,
      teacherTitle: data.teacherTitle,
      phoneNumber,
      displayPhone: formatVietnamMobileNumber(phoneNumber),
    },
    temporaryPassword,
    expiresAt,
    teacherInvite: { token: teacherInvite.token, expiresAt: teacherInvite.record.expiresAt, maxUses: teacherInvite.record.maxUses },
  }
}

export async function updateManagedTeacherAccount(actorId: string, teacherId: string, data: ManagedTeacherInput) {
  const [target] = await db.select({ id: learningUsers.id }).from(learningUsers)
    .where(and(eq(learningUsers.id, teacherId), eq(learningUsers.role, 'teacher'))).limit(1)
  if (!target) throw new ManagedAccountError(404, 'Không tìm thấy giáo viên.')
  const duplicate = await findLearningUserByUsername(data.username)
  if (duplicate && duplicate.id !== teacherId) throw new ManagedAccountError(409, 'Tên đăng nhập này đã tồn tại.')
  const { name, phoneNumber } = normalizedTeacherDetails(data)
  const updatedAt = Math.floor(Date.now() / 1000)
  await db.transaction(async (tx) => {
    await tx.update(learningUsers).set({
      name,
      username: data.username,
      email: `${data.username}@teacher.local.invalid`,
      phoneNumber,
    }).where(eq(learningUsers.id, teacherId))
    await tx.update(teacherProfiles).set({ teacherTitle: data.teacherTitle, updatedAt }).where(eq(teacherProfiles.userId, teacherId))
    await tx.insert(adminAuditEvents).values({
      id: crypto.randomUUID(),
      actorId,
      targetUserId: teacherId,
      action: 'teacher_account_updated',
      metadata: JSON.stringify({ teacherTitle: data.teacherTitle, phoneUpdated: true }),
    })
  })
  return {
    id: teacherId,
    name: formatTeacherName(name, data.teacherTitle),
    rawName: name,
    username: data.username,
    teacherTitle: data.teacherTitle,
    phoneNumber,
    displayPhone: formatVietnamMobileNumber(phoneNumber),
  }
}
