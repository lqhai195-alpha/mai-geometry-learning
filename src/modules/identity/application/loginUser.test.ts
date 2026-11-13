import { describe, expect, it } from 'vitest'
import { authenticateLearningUser, hasExpiredTemporaryPassword } from './loginUser'
import { hashPassword } from '../infrastructure/password'
import type { LearningSession } from '../domain/session'

const baseUser = {
  id: 'student-1',
  name: 'Mai',
  username: 'mai7a',
  email: 'mai7a@example.invalid',
  passwordHash: hashPassword('mat-khau-an-toan'),
  role: 'student' as const,
  status: 'active' as const,
  passwordVersion: 1,
  mustChangePassword: 0,
  temporaryPasswordExpiresAt: null,
}

describe('authenticateLearningUser', () => {
  it('normalizes the username and returns a session for valid credentials', async () => {
    const session = await authenticateLearningUser(
      { identifier: ' MAI7A ', password: 'mat-khau-an-toan' },
      {
        findUser: async (username) => username === 'mai7a' ? baseUser : null,
        toSession: async (user) => ({
          id: user.id,
          name: user.name,
          username: user.username,
          role: user.role as LearningSession['role'],
          teacherTitle: null,
          passwordVersion: user.passwordVersion,
          mustChangePassword: false,
        }),
      },
    )

    expect(session).toMatchObject({ id: 'student-1', username: 'mai7a' })
  })

  it('rejects disabled, expired, and incorrect credentials', async () => {
    const findUser = async () => ({ ...baseUser, status: 'disabled' as const })
    await expect(authenticateLearningUser({ identifier: 'mai7a', password: 'mat-khau-an-toan' }, { findUser })).resolves.toBeNull()
    await expect(authenticateLearningUser({ identifier: 'mai7a', password: 'sai' }, { findUser: async () => baseUser })).resolves.toBeNull()
    await expect(authenticateLearningUser(
      { identifier: 'mai7a', password: 'mat-khau-an-toan' },
      { findUser: async () => ({ ...baseUser, temporaryPasswordExpiresAt: 100 }), now: () => 100 },
    )).resolves.toBeNull()
  })

  it('rejects an unknown account before projecting a session', async () => {
    let projected = false
    await expect(authenticateLearningUser(
      { identifier: 'missing', password: 'secret' },
      {
        findUser: async () => null,
        toSession: async () => { projected = true; throw new Error('unexpected projection') },
      },
    )).resolves.toBeNull()
    expect(projected).toBe(false)
  })

  it('reveals an expired temporary password only after the password matches', async () => {
    const dependencies = { findUser: async () => ({ ...baseUser, temporaryPasswordExpiresAt: 100 }), now: () => 100 }
    await expect(hasExpiredTemporaryPassword({ identifier: 'mai7a', password: 'mat-khau-an-toan' }, dependencies)).resolves.toBe(true)
    await expect(hasExpiredTemporaryPassword({ identifier: 'mai7a', password: 'sai' }, dependencies)).resolves.toBe(false)
  })
})
