import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '@/db/schema'
import type { MediaStorage } from './mediaStorage'
import {
  createObjectDeletionOutboxRows,
  drainObjectStorageDeletionOutbox,
} from './objectDeletionOutbox'

let client: Client
let database: ReturnType<typeof drizzle<typeof schema>>
let testDirectory: string

describe('object storage deletion outbox', () => {
  beforeAll(async () => {
    testDirectory = await mkdtemp(join(tmpdir(), 'mai-object-outbox-'))
    client = createClient({ url: `file:${join(testDirectory, 'outbox.db')}` })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })

    await database.insert(schema.learningUsers).values({
      id: 'student-for-purge',
      name: 'Student',
      username: 'student.purge',
      email: 'student.purge@example.invalid',
      passwordHash: 'hash',
      role: 'student',
    })
    await database.insert(schema.practicalActivityVersions).values({
      id: 'activity-v1',
      lessonKey: 'cube',
      activityKey: 'creative_build',
      version: 1,
      title: 'Build',
      activityKind: 'creative_build',
      contentSnapshot: '{}',
      rubricSnapshot: '{}',
      status: 'published',
      publishedAt: 1,
    })
    await database.insert(schema.practicalSubmissions).values({
      id: 'submission-for-purge',
      studentId: 'student-for-purge',
      activityVersionId: 'activity-v1',
      contextKey: 'self',
      attributionSource: 'legacy_profile',
      status: 'submitted',
      latestAttemptId: 'attempt-for-purge',
      latestAttemptNumber: 1,
    })
    await database.insert(schema.practicalSubmissionAttempts).values({
      id: 'attempt-for-purge',
      submissionId: 'submission-for-purge',
      attemptNumber: 1,
      activityVersionId: 'activity-v1',
      status: 'submitted',
    })
    await database.insert(schema.practicalSubmissionAssets).values({
      id: 'asset-for-purge',
      attemptId: 'attempt-for-purge',
      assetKind: 'image',
      objectKey: 'practical/student-for-purge/private.jpg',
      originalFileName: 'private.jpg',
      mimeType: 'image/jpeg',
      byteSize: 10,
      uploadStatus: 'uploaded',
    })

    await database.transaction(async (tx) => {
      await tx.insert(schema.objectStorageDeletionOutbox).values(createObjectDeletionOutboxRows({
        objectKeys: ['practical/student-for-purge/private.jpg'],
        reason: 'student_account_purge',
        subjectId: 'student-for-purge',
        now: 100,
      }))
      await tx.delete(schema.learningUsers).where(eq(schema.learningUsers.id, 'student-for-purge'))
    })
  })

  afterAll(async () => {
    client.close()
    await rm(testDirectory, { recursive: true, force: true }).catch(() => undefined)
  })

  it('keeps the object key after account cascades and retries idempotently', async () => {
    expect(await database.select().from(schema.practicalSubmissionAssets)).toHaveLength(0)
    const queued = await database.select().from(schema.objectStorageDeletionOutbox)
    expect(queued).toHaveLength(1)
    expect(queued[0]?.objectKey).toBe('practical/student-for-purge/private.jpg')

    let shouldFail = true
    const deleted: string[] = []
    const storage = {
      async delete(objectKey: string) {
        if (shouldFail) throw new Error('provider details must not be persisted')
        deleted.push(objectKey)
      },
    } as MediaStorage

    await expect(drainObjectStorageDeletionOutbox({ storage, database, now: 100 }))
      .resolves.toEqual({ scanned: 1, completed: 0, failed: 1 })
    const failed = (await database.select().from(schema.objectStorageDeletionOutbox))[0]
    expect(failed).toMatchObject({
      status: 'failed',
      attempts: 1,
      lastErrorCode: 'storage_delete_failed',
    })
    expect(failed?.lastErrorCode).not.toContain('provider details')

    shouldFail = false
    await expect(drainObjectStorageDeletionOutbox({ storage, database, now: 131 }))
      .resolves.toEqual({ scanned: 1, completed: 1, failed: 0 })
    expect(deleted).toEqual(['practical/student-for-purge/private.jpg'])
    expect((await database.select().from(schema.objectStorageDeletionOutbox))[0])
      .toMatchObject({ status: 'completed', attempts: 2, lastErrorCode: null })
  })
})
