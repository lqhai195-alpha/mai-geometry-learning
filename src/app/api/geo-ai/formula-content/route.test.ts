import { describe, expect, it } from 'vitest'
import { POST } from './route'

describe('formula content curriculum boundary', () => {
  it('rejects shapes outside the Grade 7-9 student curriculum before calling AI', async () => {
    const response = await POST(new Request('http://localhost/api/geo-ai/formula-content', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shape: 'point' }),
    }))

    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toEqual({
      error: 'Shape is outside the Grade 7-9 curriculum',
    })
  })
})
