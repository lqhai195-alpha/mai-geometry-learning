import { createClient, type Client } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import * as schema from '@/db/schema'

const state = vi.hoisted(() => ({ database: null as unknown }))

vi.mock('@/db/client', () => ({
  get db() {
    return state.database
  },
  isDbConfigured: () => Boolean(state.database),
}))

let client: Client
let database: ReturnType<typeof drizzle<typeof schema>>

describe('question publication boundary', () => {
  beforeAll(async () => {
    client = createClient({ url: 'file::memory:' })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })
    state.database = database
  })

  afterAll(() => {
    state.database = null
    client.close()
  })

  it('does not fall back to catalog questions when a shape has only archived rows', async () => {
    await database.insert(schema.exerciseBank).values({
      id: 'archived-cube-question',
      shapeKey: 'cube',
      topic: 'formulas',
      questionType: 'blank',
      difficulty: 'easy',
      prompt: 'Archived question',
      answer: '0',
      status: 'archived',
    })

    const { selectPublishedStandardAssessment } = await import('./questionBankRepository')
    await expect(selectPublishedStandardAssessment({ shapeKey: 'cube' })).resolves.toBeNull()
  })
})
