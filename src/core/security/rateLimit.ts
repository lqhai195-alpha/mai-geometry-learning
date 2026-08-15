import { sql } from 'drizzle-orm'
import { getDb, type GeoAIDb } from '@/db/client'

type RateLimitDatabase = Pick<GeoAIDb, 'run'>

const maintenanceState = globalThis as unknown as { __maiRateLimitPrunedAt?: number }

type RateLimitBucket = {
  count: number
  resetAt: number
}

const globalRateLimit = globalThis as unknown as { __maiRateLimitBuckets?: Map<string, RateLimitBucket> }
const buckets = globalRateLimit.__maiRateLimitBuckets ?? new Map<string, RateLimitBucket>()
globalRateLimit.__maiRateLimitBuckets = buckets

export function requestClientKey(request: Request): string {
  const forwarded = request.headers.get('cf-connecting-ip')
    ?? request.headers.get('x-forwarded-for')?.split(',')[0]
    ?? 'unknown'
  return forwarded.trim() || 'unknown'
}

export function consumeInMemoryRateLimit({
  key,
  limit,
  windowMs,
  now = Date.now(),
}: {
  key: string
  limit: number
  windowMs: number
  now?: number
}): { allowed: boolean; retryAfterSeconds: number } {
  if (buckets.size > 10_000) {
    for (const [bucketKey, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(bucketKey)
    }
  }

  const current = buckets.get(key)
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { allowed: true, retryAfterSeconds: 0 }
  }

  if (current.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    }
  }

  current.count += 1
  return { allowed: true, retryAfterSeconds: 0 }
}

export async function consumeRateLimit({
  key,
  limit,
  windowMs,
  now = Date.now(),
  database = getDb(),
}: {
  key: string
  limit: number
  windowMs: number
  now?: number
  database?: RateLimitDatabase | null
}): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  if (!database) {
    return consumeInMemoryRateLimit({ key, limit, windowMs, now })
  }

  const nowSeconds = Math.floor(now / 1000)
  const windowSeconds = Math.max(1, Math.ceil(windowMs / 1000))
  const nextResetAt = nowSeconds + windowSeconds

  try {
    // Keep attacker-controlled identifier keys from growing forever.
    if (!maintenanceState.__maiRateLimitPrunedAt || now - maintenanceState.__maiRateLimitPrunedAt > 5 * 60 * 1000) {
      await database.run(sql`
        DELETE FROM security_rate_limits
        WHERE reset_at < ${nowSeconds - 24 * 60 * 60}
      `)
      maintenanceState.__maiRateLimitPrunedAt = now
    }
    const result = await database.run(sql`
      INSERT INTO security_rate_limits (key, count, reset_at, updated_at)
      VALUES (${key}, 1, ${nextResetAt}, ${nowSeconds})
      ON CONFLICT(key) DO UPDATE SET
        count = CASE
          WHEN security_rate_limits.reset_at <= excluded.updated_at THEN 1
          ELSE security_rate_limits.count + 1
        END,
        reset_at = CASE
          WHEN security_rate_limits.reset_at <= excluded.updated_at THEN excluded.reset_at
          ELSE security_rate_limits.reset_at
        END,
        updated_at = excluded.updated_at
      RETURNING count, reset_at
    `)
    const row = result.rows[0] as unknown as { count: number | string; reset_at: number | string } | undefined
    if (!row) throw new Error('Rate limit update returned no row')

    const count = Number(row.count)
    const resetAt = Number(row.reset_at)
    return {
      allowed: count <= limit,
      retryAfterSeconds: count <= limit ? 0 : Math.max(1, resetAt - nowSeconds),
    }
  } catch (error) {
    if (process.env.NODE_ENV === 'production') throw error
    console.warn('[rate-limit] Persistent store unavailable; using development fallback.', error)
    return consumeInMemoryRateLimit({ key, limit, windowMs, now })
  }
}
