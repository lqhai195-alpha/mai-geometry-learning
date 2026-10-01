import { describe, expect, it, vi } from 'vitest'
import { abandonPracticeSession, loadPracticeCatalog } from './practiceApi'

describe('practice API boundary', () => {
  it('loads the practice catalog without exposing response parsing to the workspace', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ grades: [], lessons: [], activeSession: null, recentAttempts: [] }), { status: 200 }))
    await expect(loadPracticeCatalog(fetcher)).resolves.toMatchObject({ grades: [], lessons: [] })
  })

  it('surfaces server errors when abandoning a session', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ error: 'Phiên đã thay đổi.' }), { status: 409 }))
    await expect(abandonPracticeSession('session-1', fetcher)).rejects.toThrow('Phiên đã thay đổi.')
  })
})
