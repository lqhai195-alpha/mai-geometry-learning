import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ enabled: true, role: 'admin', rateAllowed: true }))

vi.mock('@/core/config/runtimeEnv', () => ({
  runtimeEnvValue: (name: string) => ({
    AI_TUTOR_ENABLED: state.enabled ? 'true' : 'false',
    DEEPSEEK_API_KEY: 'test-key',
    DEEPSEEK_MODEL: 'deepseek-chat',
  })[name as 'AI_TUTOR_ENABLED' | 'DEEPSEEK_API_KEY' | 'DEEPSEEK_MODEL'],
}))
vi.mock('@/db/client', () => ({
  isDbConfigured: () => true,
}))
vi.mock('@/lib/learningAuth', () => ({
  requireLearningRole: async () => state.role !== 'guest'
    ? { ok: true, session: { id: `${state.role}-1`, role: state.role } }
    : { ok: false, status: 403 },
}))
vi.mock('@/core/security/rateLimit', () => ({
  consumeRateLimit: async () => ({ allowed: state.rateAllowed, retryAfterSeconds: 30 }),
}))

import { POST } from './route'

function request() {
  return new Request('http://localhost/api/student/tutor', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ lessonKey: 'cube', sectionId: 'explore', question: 'Hình lập phương có mấy mặt?' }),
  })
}

describe('AI tutor route for signed-in users', () => {
  beforeEach(() => {
    state.enabled = true
    state.role = 'admin'
    state.rateAllowed = true
    vi.unstubAllGlobals()
  })

  it('keeps the feature off until explicitly enabled', async () => {
    state.enabled = false
    expect((await POST(request())).status).toBe(503)
  })

  it('blocks a guest before calling DeepSeek', async () => {
    state.role = 'guest'
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    const response = await POST(request())
    expect(response.status).toBe(403)
    expect(fetch).not.toHaveBeenCalled()
  })

  it.each(['student', 'teacher', 'admin'])('streams an answer for a %s', async (role) => {
    state.role = role
    vi.stubGlobal('fetch', vi.fn(async () => new Response('data: {"choices":[{"delta":{"content":"Có 6 mặt."}}]}\n\ndata: [DONE]\n\n')))
    const response = await POST(request())
    expect(response.status).toBe(200)
    expect(await response.text()).toContain('Có 6 mặt.')
  })

  it('streams visible answer text without DeepSeek reasoning', async () => {
    const fetch = vi.fn(async (_url: string, options: RequestInit) => {
      const body = JSON.parse(options.body as string) as { stream: boolean; messages: Array<{ content: string }> }
      expect(body.stream).toBe(true)
      expect(body.messages[1]!.content).toContain('Bài đang xem: Hình lập phương')
      return new Response('data: {"choices":[{"delta":{"reasoning_content":"private thought"}}]}\n\ndata: {"choices":[{"delta":{"content":"Có 6 mặt."}}]}\n\ndata: [DONE]\n\n', {
        headers: { 'content-type': 'text/event-stream' },
      })
    })
    vi.stubGlobal('fetch', fetch)
    const response = await POST(request())
    expect(response.status).toBe(200)
    const output = await response.text()
    expect(output).toContain('Có 6 mặt.')
    expect(output).toContain('event: done')
    expect(output).not.toContain('private thought')
  })

  it('enforces the question budget before calling DeepSeek', async () => {
    state.rateAllowed = false
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    const response = await POST(request())
    expect(response.status).toBe(429)
    expect(response.headers.get('retry-after')).toBe('30')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('aborts DeepSeek when the admin stops reading', async () => {
    let providerSignal: AbortSignal | undefined
    vi.stubGlobal('fetch', vi.fn(async (_url: string, options: RequestInit) => {
      providerSignal = options.signal as AbortSignal
      return new Response(new ReadableStream<Uint8Array>({
        start(controller) { controller.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"Bắt đầu"}}]}\n\n')) },
      }))
    }))
    const response = await POST(request())
    const reader = response.body!.getReader()
    await reader.read()
    await reader.cancel()
    expect(providerSignal?.aborted).toBe(true)
  })
})
