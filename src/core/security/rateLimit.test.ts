import { describe, expect, it } from 'vitest'
import { consumeInMemoryRateLimit } from './rateLimit'

describe('in-process rate limiter', () => {
  it('blocks after the configured number of attempts and resets after the window', () => {
    const key = `test-${crypto.randomUUID()}`
    expect(consumeInMemoryRateLimit({ key, limit: 2, windowMs: 1_000, now: 1_000 }).allowed).toBe(true)
    expect(consumeInMemoryRateLimit({ key, limit: 2, windowMs: 1_000, now: 1_100 }).allowed).toBe(true)
    expect(consumeInMemoryRateLimit({ key, limit: 2, windowMs: 1_000, now: 1_200 })).toEqual({
      allowed: false,
      retryAfterSeconds: 1,
    })
    expect(consumeInMemoryRateLimit({ key, limit: 2, windowMs: 1_000, now: 2_001 }).allowed).toBe(true)
  })
})
