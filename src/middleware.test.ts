import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { config, middleware } from './middleware'

const originalAppMode = process.env.NEXT_PUBLIC_APP_MODE
const originalAuthSecret = process.env.AUTH_SECRET
const originalLegacyTools = process.env.ENABLE_LEGACY_TOOLS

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
    await expect(response.json()).resolves.toEqual({ error: 'Tính năng này không khả dụng ở chế độ công khai.' })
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

  it('keeps reviewed narration clips outside the authentication matcher', () => {
    expect(config.matcher.at(-1)).toContain('mp3')
  })
})

describe('learning page redirects', () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_APP_MODE = 'development'
    process.env.AUTH_SECRET = 'local-test-secret-with-at-least-32-characters'
    process.env.ENABLE_LEGACY_TOOLS = 'false'
  })

  afterEach(() => {
    if (originalAppMode === undefined) delete process.env.NEXT_PUBLIC_APP_MODE
    else process.env.NEXT_PUBLIC_APP_MODE = originalAppMode
    if (originalAuthSecret === undefined) delete process.env.AUTH_SECRET
    else process.env.AUTH_SECRET = originalAuthSecret
    if (originalLegacyTools === undefined) delete process.env.ENABLE_LEGACY_TOOLS
    else process.env.ENABLE_LEGACY_TOOLS = originalLegacyTools
  })

  it('sends an unauthenticated deep link to the landing auth dialog', async () => {
    const response = await middleware(new Request('http://localhost/learn/cube?step=observe'))

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe(
      'http://localhost/?auth=1&next=%2Flearn%2Fcube%3Fstep%3Dobserve',
    )
  })

  it('keeps privacy and terms pages public', async () => {
    const privacy = await middleware(new Request('http://localhost/privacy'))
    const terms = await middleware(new Request('http://localhost/terms'))

    expect(privacy.status).toBe(200)
    expect(privacy.headers.get('x-middleware-next')).toBe('1')
    expect(terms.status).toBe(200)
    expect(terms.headers.get('x-middleware-next')).toBe('1')
  })

  it('keeps the generated web app manifest public', async () => {
    const response = await middleware(new Request('http://localhost/manifest.webmanifest'))

    expect(response.status).toBe(200)
    expect(response.headers.get('x-middleware-next')).toBe('1')
    expect(config.matcher.at(-1)).toContain('webmanifest')
  })

  it('routes the retired admin page through learning authentication', async () => {
    const response = await middleware(new Request('http://localhost/admin'))

    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe('http://localhost/?auth=1&next=%2Fadmin')
  })

  it('keeps retired admin mutation APIs closed in production mode', async () => {
    const response = await middleware(new Request('http://localhost/api/admin/shapes'))

    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toEqual({ error: 'Tính năng này không khả dụng.' })
  })

  it('protects teacher contact profile APIs from anonymous requests', async () => {
    const response = await middleware(new Request('http://localhost/api/profile/contact'))

    expect(response.status).toBe(401)
    await expect(response.json()).resolves.toEqual({ error: 'Bạn cần đăng nhập.' })
  })

  it('defers page signature verification to the server component', async () => {
    const payload = Buffer.from(JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + 60,
      role: 'admin',
    })).toString('base64url')
    const response = await middleware(new Request('http://localhost/management', {
      headers: { cookie: `mai_learning_session=${payload}.invalid-signature` },
    }))

    expect(response.status).toBe(200)
    expect(response.headers.get('x-middleware-next')).toBe('1')
  })

  it('still requires a valid signature before protected APIs run', async () => {
    const payload = Buffer.from(JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + 60,
      role: 'admin',
    })).toString('base64url')
    const response = await middleware(new Request('http://localhost/api/management/overview', {
      headers: { cookie: `mai_learning_session=${payload}.invalid-signature` },
    }))

    expect(response.status).toBe(401)
  })
})
