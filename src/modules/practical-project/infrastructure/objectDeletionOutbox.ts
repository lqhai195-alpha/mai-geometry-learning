import { and, asc, eq, inArray, lte, or, sql } from 'drizzle-orm'
import { db, type GeoAIDb } from '@/db/client'
import { objectStorageDeletionOutbox } from '@/db/schema'
import type { MediaStorage } from './mediaStorage'

export type ObjectDeletionReason = 'student_account_purge' | 'practical_attempt_prune' | 'student_post_delete'

export function createObjectDeletionOutboxRows(input: {
  objectKeys: string[]
  reason: ObjectDeletionReason
  subjectId?: string | null
  now?: number
}) {
  const now = input.now ?? Math.floor(Date.now() / 1000)
  return [...new Set(input.objectKeys)].map((objectKey) => ({
    id: crypto.randomUUID(),
    objectKey,
    storageKind: 'practical_media',
    reason: input.reason,
    subjectId: input.subjectId ?? null,
    status: 'pending',
    attempts: 0,
    nextAttemptAt: now,
    createdAt: now,
    updatedAt: now,
  }))
}

export async function drainObjectStorageDeletionOutbox(input: {
  storage: MediaStorage
  database?: GeoAIDb
  objectKeys?: string[]
  limit?: number
  now?: number
}) {
  const database = input.database ?? db
  const now = input.now ?? Math.floor(Date.now() / 1000)
  const conditions = [
    eq(objectStorageDeletionOutbox.storageKind, 'practical_media'),
    or(
      eq(objectStorageDeletionOutbox.status, 'pending'),
      eq(objectStorageDeletionOutbox.status, 'failed'),
    ),
    lte(objectStorageDeletionOutbox.nextAttemptAt, now),
  ]
  if (input.objectKeys?.length) {
    conditions.push(inArray(objectStorageDeletionOutbox.objectKey, [...new Set(input.objectKeys)]))
  }

  const pending = await database.select().from(objectStorageDeletionOutbox)
    .where(and(...conditions))
    .orderBy(asc(objectStorageDeletionOutbox.createdAt))
    .limit(Math.max(1, Math.min(input.limit ?? 50, 500)))

  let completed = 0
  let failed = 0
  for (const item of pending) {
    try {
      // All supported storage implementations treat deletion of a missing key
      // as success, so a retry is idempotent.
      await input.storage.delete(item.objectKey)
      await database.update(objectStorageDeletionOutbox).set({
        status: 'completed',
        attempts: sql`${objectStorageDeletionOutbox.attempts} + 1`,
        lastErrorCode: null,
        deletedAt: now,
        updatedAt: now,
      }).where(and(
        eq(objectStorageDeletionOutbox.id, item.id),
        or(
          eq(objectStorageDeletionOutbox.status, 'pending'),
          eq(objectStorageDeletionOutbox.status, 'failed'),
        ),
      ))
      completed += 1
    } catch {
      const attempts = item.attempts + 1
      const retryDelay = Math.min(24 * 60 * 60, 30 * (2 ** Math.min(attempts - 1, 10)))
      await database.update(objectStorageDeletionOutbox).set({
        status: 'failed',
        attempts,
        lastErrorCode: 'storage_delete_failed',
        nextAttemptAt: now + retryDelay,
        updatedAt: now,
      }).where(eq(objectStorageDeletionOutbox.id, item.id))
      failed += 1
    }
  }

  return { scanned: pending.length, completed, failed }
}
