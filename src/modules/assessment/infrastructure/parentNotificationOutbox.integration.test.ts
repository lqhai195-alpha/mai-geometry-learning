import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '@/db/schema'
import type { ParentNotificationSender } from './parentNotificationOutbox'
import {
  createParentNotificationDeliveryRow,
  processParentNotificationDelivery,
} from './parentNotificationOutbox'

let client: Client
let database: ReturnType<typeof drizzle<typeof schema>>
let testDirectory: string

describe('parent notification outbox', () => {
  beforeAll(async () => {
    testDirectory = await mkdtemp(join(tmpdir(), 'mai-notification-outbox-'))
    client = createClient({ url: `file:${join(testDirectory, 'outbox.db')}` })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })
    await database.insert(schema.learningUsers).values({
      id: 'notification-student',
      name: 'Notification Student',
      username: 'notification.student',
      email: 'notification.student@example.invalid',
      passwordHash: 'hash',
      role: 'student',
      parentEmail: 'parent@example.com',
    })
    await database.insert(schema.studentSubmissions).values({
      id: 'notification-submission',
      studentId: 'notification-student',
      shapeKey: 'cube',
      source: 'lesson_practice',
      score: 7,
      total: 10,
      weakTopics: '["formulas"]',
      answers: '{}',
      parentNotified: 0,
    })
    await database.insert(schema.parentNotificationDeliveries).values(createParentNotificationDeliveryRow({
      submissionId: 'notification-submission',
      parentEmail: 'parent@example.com',
      apiKey: 'configured-for-test',
      now: 100,
    }))
  })

  afterAll(async () => {
    client.close()
    await rm(testDirectory, { recursive: true, force: true }).catch(() => undefined)
  })

  it('persists a generic failure then retries and marks notified only after confirmation', async () => {
    const fail: ParentNotificationSender = async () => ({
      status: 'failed',
      channel: 'email',
      provider: 'resend',
      errorCode: 'email_delivery_failed',
    })
    await expect(processParentNotificationDelivery({
      submissionId: 'notification-submission',
      database,
      sender: fail,
      now: 100,
    })).resolves.toEqual({ processed: true, status: 'failed' })
    expect((await database.select().from(schema.studentSubmissions))[0]?.parentNotified).toBe(0)
    expect((await database.select().from(schema.parentNotificationDeliveries))[0]).toMatchObject({
      status: 'failed',
      attempts: 1,
      lastErrorCode: 'email_delivery_failed',
      nextAttemptAt: 130,
    })

    const sent: ParentNotificationSender = async () => ({
      status: 'sent',
      channel: 'email',
      provider: 'resend',
      messageId: 'message-2',
    })
    await expect(processParentNotificationDelivery({
      submissionId: 'notification-submission',
      database,
      sender: sent,
      now: 130,
    })).resolves.toEqual({ processed: true, status: 'sent' })
    expect((await database.select().from(schema.studentSubmissions))[0]?.parentNotified).toBe(1)
    expect((await database.select().from(schema.parentNotificationDeliveries))[0]).toMatchObject({
      status: 'sent',
      attempts: 2,
      providerMessageId: 'message-2',
      lastErrorCode: null,
    })
  })
})
