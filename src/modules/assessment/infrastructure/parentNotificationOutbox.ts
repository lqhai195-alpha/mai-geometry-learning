import { and, asc, eq, lte, or } from 'drizzle-orm'
import { db, type GeoAIDb } from '@/db/client'
import {
  learningUsers,
  parentNotificationDeliveries,
  studentSubmissions,
} from '@/db/schema'
import {
  planParentNotification,
  sendParentNotification,
  type NotificationData,
  type ParentNotificationDeliveryResult,
  type ParentNotificationStatus,
} from '@/services/notification'

export type ParentNotificationSender = (data: NotificationData) => Promise<ParentNotificationDeliveryResult>

function parseWeakTopics(value: string): string[] {
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

function safeErrorCode(value: string | undefined, fallback: string): string {
  return value && /^[a-z0-9_]{1,64}$/.test(value) ? value : fallback
}

export function createParentNotificationDeliveryRow(input: {
  submissionId: string
  parentEmail?: string | null
  phoneNumber?: string | null
  now?: number
  apiKey?: string | null
}) {
  const now = input.now ?? Math.floor(Date.now() / 1000)
  const plan = planParentNotification(input, input.apiKey === undefined ? process.env.RESEND_API_KEY : input.apiKey)
  return {
    id: crypto.randomUUID(),
    submissionId: input.submissionId,
    channel: plan.channel,
    provider: plan.provider,
    status: plan.status,
    attempts: 0,
    nextAttemptAt: now,
    lastErrorCode: 'errorCode' in plan ? plan.errorCode : null,
    createdAt: now,
    updatedAt: now,
  }
}

export async function processParentNotificationDelivery(input: {
  deliveryId?: string
  submissionId?: string
  database?: GeoAIDb
  sender?: ParentNotificationSender
  now?: number
}) {
  if (!input.deliveryId && !input.submissionId) throw new Error('NOTIFICATION_DELIVERY_ID_REQUIRED')
  const database = input.database ?? db
  const now = input.now ?? Math.floor(Date.now() / 1000)
  const where = input.deliveryId
    ? eq(parentNotificationDeliveries.id, input.deliveryId)
    : eq(parentNotificationDeliveries.submissionId, input.submissionId!)
  const [record] = await database.select({
    delivery: parentNotificationDeliveries,
    submission: studentSubmissions,
    studentName: learningUsers.name,
    studentEmail: learningUsers.email,
    parentEmail: learningUsers.parentEmail,
    phoneNumber: learningUsers.phoneNumber,
  }).from(parentNotificationDeliveries)
    .innerJoin(studentSubmissions, eq(studentSubmissions.id, parentNotificationDeliveries.submissionId))
    .innerJoin(learningUsers, eq(learningUsers.id, studentSubmissions.studentId))
    .where(where)
    .limit(1)

  if (!record) return { processed: false as const, status: null }
  if (record.delivery.status === 'sent') {
    return { processed: false as const, status: 'sent' as const }
  }
  if (record.delivery.status === 'failed' && record.delivery.nextAttemptAt > now) {
    return { processed: false as const, status: 'failed' as const }
  }

  const scorePercent = record.submission.total > 0
    ? Math.round((record.submission.score / record.submission.total) * 100)
    : 0
  const result = await (input.sender ?? sendParentNotification)({
    studentName: record.studentName,
    studentEmail: record.studentEmail,
    score: record.submission.score,
    total: record.submission.total,
    scorePercent,
    weakTopics: parseWeakTopics(record.submission.weakTopics),
    shapeKey: record.submission.shapeKey,
    parentEmail: record.parentEmail,
    phoneNumber: record.phoneNumber,
  })
  const attempts = record.delivery.attempts + 1

  if (result.status === 'sent') {
    await database.transaction(async (tx) => {
      await tx.update(parentNotificationDeliveries).set({
        channel: result.channel,
        provider: result.provider,
        status: 'sent',
        attempts,
        providerMessageId: result.messageId ?? null,
        lastErrorCode: null,
        sentAt: now,
        updatedAt: now,
      }).where(eq(parentNotificationDeliveries.id, record.delivery.id))
      await tx.update(studentSubmissions).set({ parentNotified: 1 })
        .where(eq(studentSubmissions.id, record.submission.id))
    })
    return { processed: true as const, status: 'sent' as const }
  }

  const status: ParentNotificationStatus = result.status
  const retryDelay = status === 'failed'
    ? Math.min(6 * 60 * 60, 30 * (2 ** Math.min(attempts - 1, 9)))
    : 0
  await database.update(parentNotificationDeliveries).set({
    channel: result.channel,
    provider: result.provider,
    status,
    attempts,
    providerMessageId: null,
    lastErrorCode: safeErrorCode(
      result.errorCode,
      status === 'failed' ? 'notification_delivery_failed' : 'notification_provider_not_configured',
    ),
    nextAttemptAt: status === 'failed' ? now + retryDelay : 0,
    updatedAt: now,
  }).where(eq(parentNotificationDeliveries.id, record.delivery.id))
  return { processed: true as const, status }
}

export async function processPendingParentNotifications(input: {
  database?: GeoAIDb
  sender?: ParentNotificationSender
  now?: number
  limit?: number
} = {}) {
  const database = input.database ?? db
  const now = input.now ?? Math.floor(Date.now() / 1000)
  const pending = await database.select({ id: parentNotificationDeliveries.id })
    .from(parentNotificationDeliveries)
    .where(and(
      or(
        eq(parentNotificationDeliveries.status, 'queued'),
        eq(parentNotificationDeliveries.status, 'failed'),
      ),
      lte(parentNotificationDeliveries.nextAttemptAt, now),
    ))
    .orderBy(asc(parentNotificationDeliveries.createdAt))
    .limit(Math.max(1, Math.min(input.limit ?? 20, 100)))

  const statuses: ParentNotificationStatus[] = []
  for (const item of pending) {
    const result = await processParentNotificationDelivery({
      deliveryId: item.id,
      database,
      sender: input.sender,
      now,
    })
    if (result.status) statuses.push(result.status)
  }
  return statuses
}
