import { describe, expect, it } from 'vitest'
import { POST } from './route'

describe('student tutor curriculum boundary', () => {
  it('rejects questions for legacy shapes', async () => {
    const response = await POST(new Request('http://localhost/api/geo-ai/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'Điểm này là gì?', shape: 'point' }),
    }))

    expect(response.status).toBe(400)
  })
})
