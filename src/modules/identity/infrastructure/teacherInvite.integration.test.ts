import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { eq } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '@/db/schema'
import {
  consumeTeacherInvite,
  createTeacherInvite,
  hashTeacherInviteToken,
  isTeacherInviteToken,
  resolveTeacherEnrollmentCredential,
} from './teacherInvite'

let client: Client
let database: ReturnType<typeof drizzle<typeof schema>>
let testDirectory: string

describe('secure teacher invites', () => {
  beforeAll(async () => {
    testDirectory = await mkdtemp(join(tmpdir(), 'mai-teacher-invite-'))
    client = createClient({ url: `file:${join(testDirectory, 'invites.db')}` })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })
    await database.insert(schema.learningUsers).values([
      { id: 'invite-admin', name: 'Admin', username: 'invite.admin', email: 'invite.admin@example.invalid', passwordHash: 'hash', role: 'admin' },
      { id: 'invite-teacher', name: 'Teacher', username: 'invite.teacher', email: 'invite.teacher@example.invalid', passwordHash: 'hash', role: 'teacher' },
    ])
    await database.insert(schema.teacherProfiles).values({
      userId: 'invite-teacher',
      teacherCode: '4567',
      teacherTitle: 'co',
    })
  })

  afterAll(async () => {
    client.close()
    await rm(testDirectory, { recursive: true, force: true }).catch(() => undefined)
  })

  it('stores only a hash and resolves an active high-entropy invite', async () => {
    const invite = createTeacherInvite({
      teacherId: 'invite-teacher',
      createdBy: 'invite-admin',
      maxUses: 1,
      now: 100,
      expiresAt: 200,
      secretBytes: new Uint8Array(32).fill(7),
    })
    expect(isTeacherInviteToken(invite.token)).toBe(true)
    expect(invite.token).toHaveLength(51)
    expect(invite.record.tokenHash).toBe(hashTeacherInviteToken(invite.token))
    expect(JSON.stringify(invite.record)).not.toContain(invite.token)
    await database.insert(schema.teacherInvites).values(invite.record)

    await expect(resolveTeacherEnrollmentCredential({
      credential: invite.token,
      database,
      now: 150,
    })).resolves.toMatchObject({
      kind: 'invite',
      inviteId: invite.record.id,
      teacherId: 'invite-teacher',
      classroomId: null,
    })

    const attempts = await Promise.all([
      consumeTeacherInvite({ inviteId: invite.record.id, database, now: 150 }),
      consumeTeacherInvite({ inviteId: invite.record.id, database, now: 150 }),
    ])
    expect(attempts.filter(Boolean)).toHaveLength(1)
    await expect(resolveTeacherEnrollmentCredential({
      credential: invite.token,
      database,
      now: 151,
    })).resolves.toBeNull()
  })

  it('does not resolve expired invites', async () => {
    const invite = createTeacherInvite({
      teacherId: 'invite-teacher',
      createdBy: 'invite-admin',
      now: 100,
      expiresAt: 110,
      secretBytes: new Uint8Array(32).fill(8),
    })
    await database.insert(schema.teacherInvites).values(invite.record)
    await expect(resolveTeacherEnrollmentCredential({
      credential: invite.token,
      database,
      now: 110,
    })).resolves.toBeNull()
  })

  it('resolves the permanent four-digit code only while the teacher is active', async () => {
    await expect(resolveTeacherEnrollmentCredential({ credential: '4567', database })).resolves.toMatchObject({
      kind: 'teacher_code',
      teacherId: 'invite-teacher',
      inviteId: null,
    })
    await database.update(schema.teacherProfiles).set({ codeStatus: 'inactive' })
      .where(eq(schema.teacherProfiles.userId, 'invite-teacher'))
    await expect(resolveTeacherEnrollmentCredential({ credential: '4567', database })).resolves.toBeNull()
  })
})
