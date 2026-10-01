import { pbkdf2Sync, randomBytes, timingSafeEqual } from 'node:crypto'

const PASSWORD_HASH_SCHEME = 'pbkdf2-sha256'
const PASSWORD_HASH_ITERATIONS = 100_000
const LEGACY_PASSWORD_HASH_ITERATIONS = 120_000

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString('base64url')
  const hash = pbkdf2Sync(password, salt, PASSWORD_HASH_ITERATIONS, 32, 'sha256').toString('base64url')
  return `${PASSWORD_HASH_SCHEME}$${PASSWORD_HASH_ITERATIONS}$${salt}$${hash}`
}

export function verifyPassword(password: string, stored: string) {
  const versioned = stored.split('$')
  const legacy = stored.split('.')
  const isVersioned = versioned.length === 4 && versioned[0] === PASSWORD_HASH_SCHEME
  const iterations = isVersioned ? Number(versioned[1]) : LEGACY_PASSWORD_HASH_ITERATIONS
  const salt = isVersioned ? versioned[2] : legacy[0]
  const hash = isVersioned ? versioned[3] : legacy[1]
  if (!salt || !hash || !Number.isSafeInteger(iterations) || iterations < 1) return false

  try {
    const next = pbkdf2Sync(password, salt, iterations, 32, 'sha256')
    const original = Buffer.from(hash, 'base64url')
    return original.length === next.length && timingSafeEqual(original, next)
  } catch {
    // Legacy hashes above a runtime's PBKDF2 limit must be reset by an admin.
    return false
  }
}
