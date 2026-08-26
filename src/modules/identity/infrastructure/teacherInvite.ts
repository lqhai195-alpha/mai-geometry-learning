import { createHash, randomBytes } from 'node:crypto'
import { and, eq, gt, lt, sql } from 'drizzle-orm'
import { db, type GeoAIDb } from '@/db/client'
import { learningUsers, teacherInvites, teacherProfiles } from '@/db/schema'
import { isTeacherCode, normalizeTeacherCode } from '@/lib/studentAccount'

const TOKEN_PREFIX = 'mai_inv_'
const TOKEN_PATTERN = /^mai_inv_[A-Za-z0-9_-]{43}$/

type InviteReadDatabase = Pick<GeoAIDb, 'select'>
type InviteWriteDatabase = Pick<GeoAIDb, 'update'>

export function normalizeTeacherInviteToken(value: string): string {
  return value.trim()
}

export function isTeacherInviteToken(value: string): boolean {
  return TOKEN_PATTERN.test(normalizeTeacherInviteToken(value))
}

export function hashTeacherInviteToken(value: string): string {
  return createHash('sha256').update(normalizeTeacherInviteToken(value), 'utf8').digest('hex')
}

export function isLegacyTeacherCodeEnabled(): boolean {
  const configured = process.env.ALLOW_LEGACY_TEACHER_CODES
  if (configured !== undefined) return configured === 'true'
  return process.env.NODE_ENV !== 'production'
}

export function createTeacherInvite(input: {
  teacherId: string
  createdBy: string
  classroomId?: string | null
  maxUses?: number
  expiresAt?: number
  now?: number
  secretBytes?: Uint8Array
}) {
  const now = input.now ?? Math.floor(Date.now() / 1000)
  const secret = Buffer.from(input.secretBytes ?? randomBytes(32)).toString('base64url')
  const token = `${TOKEN_PREFIX}${secret}`
  if (!isTeacherInviteToken(token)) throw new Error('TEACHER_INVITE_ENTROPY_INVALID')
  const maxUses = Math.max(1, Math.min(input.maxUses ?? 100, 500))
  const expiresAt = input.expiresAt ?? now + 30 * 24 * 60 * 60
  if (expiresAt <= now) throw new Error('TEACHER_INVITE_EXPIRY_INVALID')
  const id = crypto.randomUUID()
  return {
    token,
    record: {
      id,
      tokenHash: hashTeacherInviteToken(token),
      teacherId: input.teacherId,
      classroomId: input.classroomId ?? null,
      scope: input.classroomId ? 'classroom' : 'teacher',
      status: 'active',
      maxUses,
      useCount: 0,
      expiresAt,
      createdBy: input.createdBy,
      createdAt: now,
    },
  }
}

export type TeacherEnrollmentCredential = {
  kind: 'invite' | 'legacy_code'
  inviteId: string | null
  teacherId: string
  teacherName: string
  teacherTitle: string
  classroomId: string | null
}

export async function resolveTeacherEnrollmentCredential(input: {
  credential: string
  database?: InviteReadDatabase
  now?: number
}): Promise<TeacherEnrollmentCredential | null> {
  const database = input.database ?? db
  const credential = normalizeTeacherInviteToken(input.credential)
  const now = input.now ?? Math.floor(Date.now() / 1000)

  if (isTeacherInviteToken(credential)) {
    const [result] = await database.select({
      inviteId: teacherInvites.id,
      teacherId: learningUsers.id,
      teacherName: learningUsers.name,
      teacherTitle: teacherProfiles.teacherTitle,
      classroomId: teacherInvites.classroomId,
    }).from(teacherInvites)
      .innerJoin(learningUsers, eq(learningUsers.id, teacherInvites.teacherId))
      .innerJoin(teacherProfiles, eq(teacherProfiles.userId, learningUsers.id))
      .where(and(
        eq(teacherInvites.tokenHash, hashTeacherInviteToken(credential)),
        eq(teacherInvites.status, 'active'),
        gt(teacherInvites.expiresAt, now),
        lt(teacherInvites.useCount, teacherInvites.maxUses),
        eq(learningUsers.role, 'teacher'),
        eq(learningUsers.status, 'active'),
      ))
      .limit(1)
    return result ? { kind: 'invite', ...result } : null
  }

  if (!isLegacyTeacherCodeEnabled()) return null
  const legacyCode = normalizeTeacherCode(credential)
  if (!isTeacherCode(legacyCode)) return null
  const [result] = await database.select({
    teacherId: learningUsers.id,
    teacherName: learningUsers.name,
    teacherTitle: teacherProfiles.teacherTitle,
  }).from(teacherProfiles)
    .innerJoin(learningUsers, eq(learningUsers.id, teacherProfiles.userId))
    .where(and(
      eq(teacherProfiles.teacherCode, legacyCode),
      eq(teacherProfiles.codeStatus, 'active'),
      eq(learningUsers.role, 'teacher'),
      eq(learningUsers.status, 'active'),
    ))
    .limit(1)
  return result ? {
    kind: 'legacy_code',
    inviteId: null,
    classroomId: null,
    ...result,
  } : null
}

export async function consumeTeacherInvite(input: {
  inviteId: string
  database?: InviteWriteDatabase
  now?: number
}): Promise<boolean> {
  const database = input.database ?? db
  const now = input.now ?? Math.floor(Date.now() / 1000)
  const consumed = await database.update(teacherInvites).set({
    useCount: sql`${teacherInvites.useCount} + 1`,
    lastUsedAt: now,
    status: sql`CASE WHEN ${teacherInvites.useCount} + 1 >= ${teacherInvites.maxUses} THEN 'exhausted' ELSE ${teacherInvites.status} END`,
  }).where(and(
    eq(teacherInvites.id, input.inviteId),
    eq(teacherInvites.status, 'active'),
    gt(teacherInvites.expiresAt, now),
    lt(teacherInvites.useCount, teacherInvites.maxUses),
  )).returning({ id: teacherInvites.id })
  return consumed.length === 1
}
