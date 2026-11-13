import type { LearningUserRow } from '@/db/schema'
import { findLearningUserByUsername, publicUser } from '../infrastructure/learningUserRepository'
import { verifyPassword } from '../infrastructure/password'
import type { LearningSession } from '../domain/session'

type LoginUser = Pick<LearningUserRow, 'id' | 'name' | 'username' | 'email' | 'passwordHash' | 'role' | 'status' | 'passwordVersion' | 'mustChangePassword' | 'temporaryPasswordExpiresAt'>

type LoginDependencies = {
  findUser?: (username: string) => Promise<LoginUser | null>
  toSession?: (user: LoginUser) => Promise<LearningSession>
  now?: () => number
}

/** Authenticates a user without coupling the transport route to persistence details. */
export async function authenticateLearningUser(
  input: { identifier: string; password: string },
  dependencies: LoginDependencies = {},
): Promise<LearningSession | null> {
  const username = input.identifier.trim().toLowerCase()
  const findUser = dependencies.findUser ?? findLearningUserByUsername
  const toSession = dependencies.toSession ?? publicUser
  const user = await findUser(username)
  const now = dependencies.now?.() ?? Math.floor(Date.now() / 1000)

  if (!user
    || user.status !== 'active'
    || (user.temporaryPasswordExpiresAt !== null && user.temporaryPasswordExpiresAt <= now)
    || !verifyPassword(input.password, user.passwordHash)) {
    return null
  }

  return toSession(user)
}

export async function hasExpiredTemporaryPassword(
  input: { identifier: string; password: string },
  dependencies: Pick<LoginDependencies, 'findUser' | 'now'> = {},
): Promise<boolean> {
  const user = await (dependencies.findUser ?? findLearningUserByUsername)(input.identifier.trim().toLowerCase())
  const now = dependencies.now?.() ?? Math.floor(Date.now() / 1000)
  return Boolean(user && user.status === 'active'
    && user.temporaryPasswordExpiresAt !== null
    && user.temporaryPasswordExpiresAt <= now
    && verifyPassword(input.password, user.passwordHash))
}
