import { createHmac, pbkdf2Sync, randomBytes, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { eq } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { learningUsers, teacherProfiles, type LearningUserRow } from '@/db/schema'
import {
  getSessionSecret,
  LEARNING_SESSION_COOKIE,
  LEARNING_SESSION_MAX_AGE_SECONDS,
} from '@/core/security/sessionConfig'
import { formatTeacherName, isTeacherTitle, type TeacherTitle } from './teacherIdentity'

export type LearningRole = 'admin' | 'teacher' | 'student'

export type LearningSession = {
  id: string
  name: string
  username: string
  role: LearningRole
  teacherTitle: TeacherTitle | null
  passwordVersion: number
  mustChangePassword: boolean
}

type CachedLearningSession = {
  expiresAt: number
  user: LearningSession
}

const PASSWORD_HASH_SCHEME = 'pbkdf2-sha256'
const PASSWORD_HASH_ITERATIONS = 100_000
const LEGACY_PASSWORD_HASH_ITERATIONS = 120_000
const SESSION_VALIDATION_CACHE_TTL_MS = 5_000
const SESSION_VALIDATION_CACHE_MAX_ENTRIES = 128
const sessionValidationCache = new Map<string, CachedLearningSession>()
const sessionValidationInFlight = new Map<string, Promise<LearningSession | null>>()

function base64url(input: string | Buffer) {
  return Buffer.from(input).toString('base64url')
}

function sign(payload: string) {
  const secret = getSessionSecret()
  if (!secret) throw new Error('AUTH_SECRET must contain at least 32 characters.')
  return createHmac('sha256', secret).update(payload).digest('base64url')
}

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

export function sessionMatchesUser(session: LearningSession, user: Pick<LearningUserRow, 'role' | 'status' | 'passwordVersion'>): boolean {
  return user.role === session.role
    && user.status === 'active'
    && user.passwordVersion === session.passwordVersion
}

export function createSessionToken(user: LearningSession) {
  const payload = base64url(JSON.stringify({
    ...user,
    exp: Math.floor(Date.now() / 1000) + LEARNING_SESSION_MAX_AGE_SECONDS,
  }))
  return `${payload}.${sign(payload)}`
}

export function parseSessionToken(token?: string): LearningSession | null {
  if (!getSessionSecret()) return null
  if (!token) return null
  const [payload, signature] = token.split('.')
  if (!payload || !signature || sign(payload) !== signature) return null
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as LearningSession & { exp?: number }
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null
    if (parsed.role !== 'admin' && parsed.role !== 'teacher' && parsed.role !== 'student') return null
    if (typeof parsed.username !== 'string' || typeof parsed.passwordVersion !== 'number') return null
    return {
      id: parsed.id,
      name: parsed.name,
      username: parsed.username,
      role: parsed.role,
      teacherTitle: isTeacherTitle(parsed.teacherTitle) ? parsed.teacherTitle : null,
      passwordVersion: parsed.passwordVersion,
      mustChangePassword: Boolean(parsed.mustChangePassword),
    }
  } catch {
    return null
  }
}

export async function setLearningCookie(user: LearningSession) {
  const cookieStore = await cookies()
  cookieStore.set(LEARNING_SESSION_COOKIE, createSessionToken(user), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: LEARNING_SESSION_MAX_AGE_SECONDS,
  })
  cacheValidatedSession(user)
}

export async function clearLearningCookie() {
  const cookieStore = await cookies()
  cookieStore.delete(LEARNING_SESSION_COOKIE)
}

function sessionCacheKey(session: LearningSession) {
  return `${session.id}:${session.role}:${session.passwordVersion}`
}

function cacheValidatedSession(user: LearningSession) {
  if (sessionValidationCache.size >= SESSION_VALIDATION_CACHE_MAX_ENTRIES) {
    const oldestKey = sessionValidationCache.keys().next().value
    if (oldestKey) sessionValidationCache.delete(oldestKey)
  }
  sessionValidationCache.set(sessionCacheKey(user), {
    expiresAt: Date.now() + SESSION_VALIDATION_CACHE_TTL_MS,
    user,
  })
}

export function invalidateLearningSessionCache(userId: string) {
  for (const key of sessionValidationCache.keys()) {
    if (key.startsWith(`${userId}:`)) sessionValidationCache.delete(key)
  }
}

export async function getSignedLearningSession(): Promise<LearningSession | null> {
  const cookieStore = await cookies()
  return parseSessionToken(cookieStore.get(LEARNING_SESSION_COOKIE)?.value)
}

async function validateLearningSession(session: LearningSession): Promise<LearningSession | null> {
  if (!session) return null
  if (!isDbConfigured()) return null

  const cacheKey = sessionCacheKey(session)
  const cached = sessionValidationCache.get(cacheKey)
  if (cached && cached.expiresAt > Date.now()) return cached.user
  if (cached) sessionValidationCache.delete(cacheKey)

  const existingValidation = sessionValidationInFlight.get(cacheKey)
  if (existingValidation) return existingValidation

  const validation = (async () => {
    const [currentUser] = await db
      .select({
        id: learningUsers.id,
        name: learningUsers.name,
        username: learningUsers.username,
        role: learningUsers.role,
        status: learningUsers.status,
        passwordVersion: learningUsers.passwordVersion,
        mustChangePassword: learningUsers.mustChangePassword,
      })
      .from(learningUsers)
      .where(eq(learningUsers.id, session.id))
      .limit(1)

    if (!currentUser || !sessionMatchesUser(session, currentUser)) return null
    const user = await publicUser(currentUser)
    cacheValidatedSession(user)
    return user
  })()

  sessionValidationInFlight.set(cacheKey, validation)
  try {
    return await validation
  } finally {
    sessionValidationInFlight.delete(cacheKey)
  }
}

export async function getLearningSession(): Promise<LearningSession | null> {
  const session = await getSignedLearningSession()
  return session ? validateLearningSession(session) : null
}

export async function requireLearningRole(role?: LearningRole) {
  const session = await getLearningSession()
  if (!session) return { ok: false as const, status: 401 as const, session: null }
  if (session.role === 'admin' && role !== 'student') return { ok: true as const, status: 200 as const, session }
  if (role && session.role !== role) return { ok: false as const, status: 403 as const, session }
  return { ok: true as const, status: 200 as const, session }
}

export async function publicUser(row: Pick<LearningUserRow, 'id' | 'name' | 'username' | 'role' | 'passwordVersion' | 'mustChangePassword'>): Promise<LearningSession> {
  const teacherTitle = row.role === 'teacher' && isDbConfigured()
    ? (await db.select({ teacherTitle: teacherProfiles.teacherTitle })
        .from(teacherProfiles)
        .where(eq(teacherProfiles.userId, row.id))
        .limit(1))[0]?.teacherTitle
    : null
  const normalizedTeacherTitle = isTeacherTitle(teacherTitle) ? teacherTitle : null
  return {
    id: row.id,
    name: row.role === 'teacher' ? formatTeacherName(row.name, normalizedTeacherTitle) : row.name,
    username: row.username,
    role: row.role as LearningRole,
    teacherTitle: normalizedTeacherTitle,
    passwordVersion: row.passwordVersion,
    mustChangePassword: Boolean(row.mustChangePassword),
  }
}

export async function findLearningUserByUsername(username: string) {
  if (!isDbConfigured()) return null
  const [user] = await db
    .select()
    .from(learningUsers)
    .where(eq(learningUsers.username, username.toLowerCase()))
    .limit(1)
  return user ?? null
}
