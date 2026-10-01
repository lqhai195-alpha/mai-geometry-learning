import { describe, expect, it, vi } from 'vitest'
import { addPracticalComment, loadPracticalActivities, preparePracticalSubmission } from './practicalApi'

describe('practical API boundary', () => {
  it('loads viewer mode and activities through one typed boundary', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ viewerMode: true, activities: [] }), { status: 200 }))
    await expect(loadPracticalActivities('cube', null, fetcher)).resolves.toEqual({ viewerMode: true, activities: [] })
  })

  it('keeps preparation payload and server errors out of the component', async () => {
    const fetcher = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect(JSON.parse(String(init?.body))).toMatchObject({ checklist: { safe: true } })
      return new Response(JSON.stringify({ attemptId: 'attempt-1', uploadIntents: [] }), { status: 201 })
    })
    await expect(preparePracticalSubmission('/api/practical/submissions', { checklist: { safe: true } }, fetcher)).resolves.toMatchObject({ attemptId: 'attempt-1' })

    const failingFetcher = vi.fn(async () => new Response(JSON.stringify({ error: 'Không có quyền.' }), { status: 403 }))
    await expect(addPracticalComment('submission-1', 'attempt-1', 'Xin chào', failingFetcher)).rejects.toThrow('Không có quyền.')
  })
})
