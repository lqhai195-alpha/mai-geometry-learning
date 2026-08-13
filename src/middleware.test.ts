import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { middleware } from './middleware'

const originalAppMode = process.env.NEXT_PUBLIC_APP_MODE

describe('preview curriculum access', () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_APP_MODE = 'preview'
  })

  afterEach(() => {
    if (originalAppMode === undefined) delete process.env.NEXT_PUBLIC_APP_MODE
    else process.env.NEXT_PUBLIC_APP_MODE = originalAppMode
  })

  it('allows reading a selected curriculum lesson', async () => {
    const response = await middleware(new Request('http://localhost/api/curriculum/lessons/cube'))

    expect(response.status).toBe(200)
    expect(response.headers.get('x-middleware-next')).toBe('1')
  })

  it('blocks curriculum mutations in the public preview', async () => {
    const response = await middleware(new Request('http://localhost/api/curriculum/lessons', {
      method: 'POST',
    }))

    expect(response.status).toBe(403)
    await expect(response.json()).resolves.toEqual({ error: 'Tính năng này bị tắt trong bản xem thử.' })
  })

  it('blocks assessment sessions and submissions in the public preview', async () => {
    const start = await middleware(new Request('http://localhost/api/student/assessment-sessions', {
      method: 'POST',
    }))
    const submit = await middleware(new Request('http://localhost/api/student/submissions', {
      method: 'POST',
    }))

    expect(start.status).toBe(403)
    expect(submit.status).toBe(403)
  })

  it('blocks reading and mutating student progress in the public preview', async () => {
    const read = await middleware(new Request('http://localhost/api/student/progress'))
    const update = await middleware(new Request('http://localhost/api/student/progress', {
      method: 'PATCH',
    }))

    expect(read.status).toBe(403)
    expect(update.status).toBe(403)
  })
})
