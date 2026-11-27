import { createClient, type Client } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { eq } from 'drizzle-orm'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import * as schema from '@/db/schema'

const state = vi.hoisted(() => ({
  database: null as unknown,
  role: 'admin' as 'admin' | 'teacher' | 'student',
  id: 'editor-admin',
}))

vi.mock('@/db/client', () => ({
  get db() { return state.database },
  isDbConfigured: () => Boolean(state.database),
}))
vi.mock('@/lib/learningAuth', () => ({
  requireLearningRole: async () => ({ ok: true, status: 200, session: { id: state.id, role: state.role } }),
}))

import { POST } from './route'
import { PATCH as updateEntry } from './[entryId]/route'
import { PATCH as updateCatalog } from './catalog/[targetId]/route'

let client: Client
let database: ReturnType<typeof drizzle<typeof schema>>
let temporaryDirectory: string
const question = {
  shapeKey: 'cube', gradeLevel: 7, topic: 'formulas', practiceTopicCode: 'formula',
  questionType: 'choice', difficulty: 'easy', prompt: 'Công thức thể tích là gì?',
  options: ['a³', '3a', '6a²', 'a²'], answerIndex: 0,
  explanation: 'Thể tích bằng tích ba cạnh.', hint: 'Nhân ba cạnh bằng nhau.',
}

async function create(input: Record<string, unknown>) {
  return POST(new Request('http://test/api/question-editorial', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  }))
}
async function action(id: string, body: Record<string, unknown>) {
  return updateEntry(new Request(`http://test/api/question-editorial/${id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }), { params: Promise.resolve({ entryId: id }) })
}

describe('question editorial workflow', () => {
  beforeAll(async () => {
    temporaryDirectory = mkdtempSync(join(tmpdir(), 'question-editorial-'))
    client = createClient({ url: `file:${join(temporaryDirectory, 'test.db')}` })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })
    state.database = database
    await database.insert(schema.learningUsers).values([
      { id: 'editor-admin', username: 'editor.admin', name: 'Admin', email: 'editor-admin@example.invalid', role: 'admin', passwordHash: 'test' },
      { id: 'editor-teacher', username: 'editor.teacher', name: 'Teacher', email: 'editor-teacher@example.invalid', role: 'teacher', passwordHash: 'test' },
    ])
  })
  afterAll(() => { state.database = null; client.close(); rmSync(temporaryDirectory, { recursive: true, force: true }) })

  it('saves an incomplete draft, validates publication, and keeps a versioned shared question', async () => {
    state.role = 'admin'; state.id = 'editor-admin'
    const created = await create({ scope: 'shared', question: { ...question, prompt: '', options: ['', '', '', ''], explanation: '' } })
    expect(created.status).toBe(201)
    const id = (await created.json()).id as string
    expect((await action(id, { action: 'publish' })).status).toBe(400)
    expect((await action(id, { action: 'save', question })).status).toBe(200)
    const published = await action(id, { action: 'publish' })
    expect(published.status).toBe(200)
    const targetId = (await published.json()).targetId as string
    const [row] = await database.select().from(schema.exerciseBank).where(eq(schema.exerciseBank.id, targetId))
    expect(row).toMatchObject({ prompt: question.prompt, answer: 'a³', status: 'published', editorialRevision: 1, sourceKind: 'admin_authored' })

    const archived = await updateCatalog(new Request(`http://test/api/question-editorial/catalog/${targetId}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scope: 'shared', action: 'archive' }),
    }), { params: Promise.resolve({ targetId }) })
    expect(archived.status).toBe(200)
    const [afterArchive] = await database.select().from(schema.exerciseBank).where(eq(schema.exerciseBank.id, targetId))
    expect(afterArchive).toMatchObject({ status: 'archived', editorialRevision: 2 })
  })

  it('requires admin approval for suggestions and preserves the question id', async () => {
    state.role = 'admin'; state.id = 'editor-admin'
    const original = await create({ scope: 'shared', question })
    const originalId = (await original.json()).id as string
    const targetId = (await (await action(originalId, { action: 'publish' })).json()).targetId as string

    state.role = 'teacher'; state.id = 'editor-teacher'
    const suggested = await create({ scope: 'shared', targetId, question: { ...question, prompt: 'Công thức đúng của hình lập phương?' }, suggested: true })
    expect(suggested.status).toBe(201)
    const suggestionId = (await suggested.json()).id as string
    expect((await action(suggestionId, { action: 'publish' })).status).toBe(403)

    state.role = 'admin'; state.id = 'editor-admin'
    const approved = await action(suggestionId, { action: 'publish' })
    expect(approved.status).toBe(200)
    expect((await approved.json()).targetId).toBe(targetId)
    const [row] = await database.select().from(schema.exerciseBank).where(eq(schema.exerciseBank.id, targetId))
    expect(row?.prompt).toBe('Công thức đúng của hình lập phương?')
    expect(row?.editorialRevision).toBe(2)
  })

  it('lets a teacher publish and archive only their own question', async () => {
    state.role = 'teacher'; state.id = 'editor-teacher'
    const created = await create({ scope: 'personal', question })
    const id = (await created.json()).id as string
    const published = await action(id, { action: 'publish' })
    expect(published.status).toBe(200)
    const targetId = (await published.json()).targetId as string
    const [row] = await database.select().from(schema.teacherExercises).where(eq(schema.teacherExercises.id, targetId))
    expect(row).toMatchObject({ teacherId: 'editor-teacher', status: 'published', answer: 'a³' })
    const archive = await updateCatalog(new Request(`http://test/api/question-editorial/catalog/${targetId}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scope: 'personal', action: 'archive' }),
    }), { params: Promise.resolve({ targetId }) })
    expect(archive.status).toBe(200)
    const [afterArchive] = await database.select().from(schema.teacherExercises).where(eq(schema.teacherExercises.id, targetId))
    expect(afterArchive?.status).toBe('archived')
  })
})
