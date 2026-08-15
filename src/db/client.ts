import { createRequire } from 'node:module'
import type { Client } from '@libsql/client'
import { createClient as createHttpClient } from '@libsql/client/http'
import { drizzle } from 'drizzle-orm/libsql/http'
import { runtimeEnvValue } from '@/core/config/runtimeEnv'
import * as schema from './schema'

function createDatabaseClient(url: string, authToken?: string): Client {
  if (/^(?:libsql|https?|wss?):/.test(url)) {
    return createHttpClient({ url, authToken })
  }

  // Local file databases need the native Node client, which is never invoked
  // by the Cloudflare runtime because production always uses a remote URL.
  const require = createRequire(import.meta.url)
  const { createClient } = require('@libsql/client') as typeof import('@libsql/client')
  return createClient({ url, authToken })
}

function createDb() {
  const url = runtimeEnvValue('TURSO_URL')
  const authToken = runtimeEnvValue('TURSO_AUTH_TOKEN')

  if (!url) {
    return null
  }

  try {
    const client = createDatabaseClient(url, authToken)
    return drizzle(client, { schema })
  } catch (error) {
    // Never throw at import time — a module-eval throw on workerd produces an
    // opaque HTML 500 that bypasses every route-level try/catch.
    console.error('[db] createClient failed:', error)
    return null
  }
}

export type GeoAIDb = NonNullable<ReturnType<typeof createDb>>

const globalForDb = globalThis as unknown as {
  __geoAIDb?: GeoAIDb | null
  __geoAIDbConfigKey?: string
}

export function getDb(): GeoAIDb | null {
  const url = runtimeEnvValue('TURSO_URL')
  if (!url) return null

  const authToken = runtimeEnvValue('TURSO_AUTH_TOKEN')
  const configKey = `${url}\u0000${authToken ?? ''}`
  if (globalForDb.__geoAIDbConfigKey === configKey && globalForDb.__geoAIDb !== undefined) {
    return globalForDb.__geoAIDb
  }

  globalForDb.__geoAIDbConfigKey = configKey
  globalForDb.__geoAIDb = createDb()
  return globalForDb.__geoAIDb
}

export function isDbConfigured(): boolean {
  return getDb() !== null
}

// OpenNext populates Cloudflare secrets at request time, after module evaluation.
// This proxy defers the real client lookup until a repository actually uses it.
export const db = new Proxy({} as GeoAIDb, {
  get(_target, property) {
    const activeDb = getDb()
    if (!activeDb) throw new Error('Database chưa cấu hình.')

    const value = Reflect.get(activeDb as object, property, activeDb)
    return typeof value === 'function' ? value.bind(activeDb) : value
  },
})
