import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import * as schema from '@/db/schema'

const state = vi.hoisted(() => ({ database: null as unknown, ownerId: 'admin-a', role: 'admin' }))
vi.mock('@/db/client', () => ({
  get db() { return state.database },
  isDbConfigured: () => Boolean(state.database),
}))
vi.mock('@/core/config/runtimeEnv', () => ({ runtimeEnvValue: () => 'true' }))
vi.mock('@/lib/learningAuth', () => ({
  requireLearningRole: async () => state.role !== 'guest'
    ? { ok: true, session: { id: state.ownerId, role: state.role } }
    : { ok: false, status: 403 },
}))

import { GET as listConversations } from './route'
import { DELETE, GET, PUT } from './[id]/route'

let client: Client
let directory: string
const id = crypto.randomUUID()
const context = { params: Promise.resolve({ id }) }
const messages = [
  { role: 'user', content: 'Hình lập phương có mấy mặt?' },
  { role: 'assistant', content: 'Hình lập phương có 6 mặt.' },
]

describe('AI tutor conversation history', () => {
  beforeAll(async () => {
    directory = await mkdtemp(join(tmpdir(), 'mai-tutor-history-'))
    client = createClient({ url: `file:${join(directory, 'history.db')}` })
    const database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })
    for (const [ownerId, role] of [['admin-a', 'admin'], ['admin-b', 'admin'], ['teacher-a', 'teacher'], ['student-a', 'student']] as const) {
      await database.insert(schema.learningUsers).values({
        id: ownerId, name: ownerId, username: ownerId, email: `${ownerId}@example.invalid`,
        passwordHash: 'test', role, status: 'active', passwordVersion: 1, mustChangePassword: 0,
      })
    }
    state.database = database
  })

  afterAll(async () => {
    state.database = null
    client.close()
    await rm(directory, { recursive: true, force: true })
  })

  it('saves, reopens and deletes a conversation only for its owner', async () => {
    const request = new Request(`http://test/api/student/tutor/conversations/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lessonKey: 'cube', sectionId: 'explore', messages }),
    })
    expect((await PUT(request, context)).status).toBe(201)
    expect((await listConversations()).status).toBe(200)
    expect(((await (await listConversations()).json()) as { conversations: unknown[] }).conversations).toHaveLength(1)
    const opened = await GET(new Request('http://test'), context)
    expect(((await opened.json()) as { conversation: { messages: unknown[] } }).conversation.messages).toEqual(messages)

    state.ownerId = 'admin-b'
    expect(((await (await listConversations()).json()) as { conversations: unknown[] }).conversations).toHaveLength(0)
    expect((await GET(new Request('http://test'), context)).status).toBe(404)
    expect((await DELETE(new Request('http://test', { method: 'DELETE' }), context)).status).toBe(200)
    state.ownerId = 'admin-a'
    expect((await GET(new Request('http://test'), context)).status).toBe(200)
    expect((await DELETE(new Request('http://test', { method: 'DELETE' }), context)).status).toBe(200)
    expect((await GET(new Request('http://test'), context)).status).toBe(404)
  })

  it.each([['teacher-a', 'teacher'], ['student-a', 'student']] as const)('isolates the %s account history', async (ownerId, role) => {
    state.ownerId = ownerId
    state.role = role
    expect((await listConversations()).status).toBe(200)
    expect(((await (await listConversations()).json()) as { conversations: unknown[] }).conversations).toHaveLength(0)
    expect((await GET(new Request('http://test'), context)).status).toBe(404)
  })

  it('blocks guests', async () => {
    state.role = 'guest'
    expect((await listConversations()).status).toBe(403)
    expect((await GET(new Request('http://test'), context)).status).toBe(403)
  })
})
