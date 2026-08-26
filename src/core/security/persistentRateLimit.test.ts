import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import * as schema from '@/db/schema'
import { consumeRateLimit } from './rateLimit'

let client: Client
let database: ReturnType<typeof drizzle<typeof schema>>
let testDirectory: string

describe('persistent rate limiter', () => {
  beforeAll(async () => {
    testDirectory = await mkdtemp(join(tmpdir(), 'mai-rate-limit-'))
    client = createClient({ url: `file:${join(testDirectory, 'security.db')}` })
    await client.executeMultiple(`
      CREATE TABLE security_rate_limits (
        key TEXT PRIMARY KEY NOT NULL,
        count INTEGER DEFAULT 0 NOT NULL,
        reset_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
      CREATE INDEX security_rate_limits_reset_idx ON security_rate_limits (reset_at);
    `)
    database = drizzle(client, { schema })
  })

  afterAll(async () => {
    client.close()
    await rm(testDirectory, { recursive: true, force: true }).catch(() => undefined)
  })

  it('shares an atomic fixed window across requests and resets it on time', async () => {
    const key = `login:${crypto.randomUUID()}`
    expect((await consumeRateLimit({ key, limit: 2, windowMs: 1_000, now: 1_000, database })).allowed).toBe(true)
    expect((await consumeRateLimit({ key, limit: 2, windowMs: 1_000, now: 1_100, database })).allowed).toBe(true)
    expect(await consumeRateLimit({ key, limit: 2, windowMs: 1_000, now: 1_200, database })).toEqual({
      allowed: false,
      retryAfterSeconds: 1,
    })
    expect((await consumeRateLimit({ key, limit: 2, windowMs: 1_000, now: 2_000, database })).allowed).toBe(true)
  })
})
