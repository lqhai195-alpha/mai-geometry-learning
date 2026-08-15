import { describe, expect, it } from 'vitest'
import { hashPassword, sessionMatchesUser, verifyPassword, type LearningSession } from './learningAuth'

const session: LearningSession = {
  id: 'student-1',
  name: 'Mai',
  username: 'mai7a',
  role: 'student',
  teacherTitle: null,
  passwordVersion: 3,
  mustChangePassword: false,
}

describe('revocable learning session', () => {
  it('invalidates old sessions after an admin password reset', () => {
    expect(sessionMatchesUser(session, { role: 'student', status: 'active', passwordVersion: 3 })).toBe(true)
    expect(sessionMatchesUser(session, { role: 'student', status: 'active', passwordVersion: 4 })).toBe(false)
  })

  it('rejects disabled accounts and changed roles', () => {
    expect(sessionMatchesUser(session, { role: 'student', status: 'disabled', passwordVersion: 3 })).toBe(false)
    expect(sessionMatchesUser(session, { role: 'admin', status: 'active', passwordVersion: 3 })).toBe(false)
  })
})

describe('portable password hashes', () => {
  it('creates a versioned hash within the Cloudflare PBKDF2 limit', () => {
    const hash = hashPassword('mat-khau-an-toan')

    expect(hash).toMatch(/^pbkdf2-sha256\$100000\$/)
    expect(verifyPassword('mat-khau-an-toan', hash)).toBe(true)
    expect(verifyPassword('sai-mat-khau', hash)).toBe(false)
  })
})
