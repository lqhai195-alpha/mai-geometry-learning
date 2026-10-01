import { describe, expect, it, vi } from 'vitest'
import {
  isEnrollmentCredential,
  lookupTeacherEnrollment,
  normalizeEnrollmentCredential,
  submitAuth,
} from './authApi'

describe('auth API boundary', () => {
  it('normalizes legacy codes while preserving invite tokens', () => {
    expect(normalizeEnrollmentCredential(' 12-34 ')).toBe('1234')
    expect(normalizeEnrollmentCredential(' mai_inv_abc ')).toBe('mai_inv_abc')
    expect(isEnrollmentCredential('1234')).toBe(true)
    expect(isEnrollmentCredential('invalid')).toBe(false)
  })

  it('maps enrollment responses and preserves server error codes', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ code: 'REGISTRATION_YEAR_NOT_CONFIGURED' }), { status: 503 }))
    await expect(lookupTeacherEnrollment('1234', {}, fetcher)).rejects.toMatchObject({ code: 'REGISTRATION_YEAR_NOT_CONFIGURED' })
  })

  it('serializes auth payloads and returns the user', async () => {
    const fetcher = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect(JSON.parse(String(init?.body))).toEqual({ identifier: 'mai7a', password: 'secret' })
      return new Response(JSON.stringify({ user: { id: '1', name: 'Mai', username: 'mai7a', role: 'student', mustChangePassword: false } }), { status: 200 })
    })
    await expect(submitAuth('login', { identifier: 'mai7a', password: 'secret' }, fetcher)).resolves.toMatchObject({ id: '1' })
  })
})
