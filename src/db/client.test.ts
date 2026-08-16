import { afterEach, describe, expect, it } from 'vitest'

const originalUrl = process.env.TURSO_URL
const originalToken = process.env.TURSO_AUTH_TOKEN

function resetDatabaseSingleton() {
  const state = globalThis as unknown as {
    __geoAIDb?: unknown
    __geoAIDbConfigKey?: string
  }
  delete state.__geoAIDb
  delete state.__geoAIDbConfigKey
}

afterEach(() => {
  if (originalUrl === undefined) delete process.env.TURSO_URL
  else process.env.TURSO_URL = originalUrl

  if (originalToken === undefined) delete process.env.TURSO_AUTH_TOKEN
  else process.env.TURSO_AUTH_TOKEN = originalToken

  resetDatabaseSingleton()
})

describe('lazy database client', () => {
  it('can initialize after runtime environment variables become available', async () => {
    delete process.env.TURSO_URL
    delete process.env.TURSO_AUTH_TOKEN
    resetDatabaseSingleton()

    const { db, getDb, isDbConfigured } = await import('./client')
    expect(getDb()).toBeNull()

    process.env.TURSO_URL = 'file::memory:'

    expect(isDbConfigured()).toBe(true)
    expect(typeof db.select).toBe('function')
  }, 15_000)
})
