import { createHmac, pbkdf2Sync, randomBytes, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { eq } from 'drizzle-orm'
import { db } from '@/db/client'
import { learningUsers, type LearningUserRow } from '@/db/schema'
import {
  getSessionSecret,
  LEARNING_SESSION_COOKIE,
  LEARNING_SESSION_MAX_AGE_SECONDS,
} from '@/core/security/sessionConfig'

export type LearningRole = 'admin' | 'teacher' | 'student'

export type LearningSession = {
  id: string
  name: string
  email: string
  role: LearningRole
}

function configuredAdmin(): LearningSession | null {
  const username = process.env.ADMIN_USERNAME?.trim()
  const password = process.env.ADMIN_PASSWORD?.trim()
  if (!username || !password) return null
  return {
    id: 'env-admin',
    name: 'Admin',
    email: username,
    role: 'admin',
  }
}

export function verifyEnvAdmin(identifier: string, password: string): LearningSession | null {
  const admin = configuredAdmin()
  if (!admin) return null
  if (identifier.trim().toLowerCase() !== admin.email.toLowerCase()) return null
  const configuredPassword = process.env.ADMIN_PASSWORD
  if (!configuredPassword) return null
  const supplied = Buffer.from(password)
  const expected = Buffer.from(configuredPassword)
  return supplied.length === expected.length && timingSafeEqual(supplied, expected) ? admin : null
}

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
  const hash = pbkdf2Sync(password, salt, 120_000, 32, 'sha256').toString('base64url')
  return `${salt}.${hash}`
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split('.')
  if (!salt || !hash) return false
  const next = pbkdf2Sync(password, salt, 120_000, 32, 'sha256')
  const original = Buffer.from(hash, 'base64url')
  return original.length === next.length && timingSafeEqual(original, next)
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
    return { id: parsed.id, name: parsed.name, email: parsed.email, role: parsed.role }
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
}

export async function clearLearningCookie() {
  const cookieStore = await cookies()
  cookieStore.delete(LEARNING_SESSION_COOKIE)
}

export async function getLearningSession(): Promise<LearningSession | null> {
  const cookieStore = await cookies()
  const session = parseSessionToken(cookieStore.get(LEARNING_SESSION_COOKIE)?.value)
  if (!session || session.id === 'env-admin') return session
  if (!db) return null

  const [currentUser] = await db
    .select({ id: learningUsers.id, name: learningUsers.name, email: learningUsers.email, role: learningUsers.role })
    .from(learningUsers)
    .where(eq(learningUsers.id, session.id))
    .limit(1)

  if (!currentUser || currentUser.role !== session.role) return null
  return publicUser(currentUser)
}

export async function requireLearningRole(role?: LearningRole) {
  const session = await getLearningSession()
  if (!session) return { ok: false as const, status: 401 as const, session: null }
  if (session.role === 'admin' && role !== 'student') return { ok: true as const, status: 200 as const, session }
  if (role && session.role !== role) return { ok: false as const, status: 403 as const, session }
  return { ok: true as const, status: 200 as const, session }
}

export function publicUser(row: Pick<LearningUserRow, 'id' | 'name' | 'email' | 'role'>): LearningSession {
  return { id: row.id, name: row.name, email: row.email, role: row.role as LearningRole }
}

export async function findLearningUserByEmail(email: string) {
  if (!db) return null
  const [user] = await db
    .select()
    .from(learningUsers)
    .where(eq(learningUsers.email, email.toLowerCase()))
    .limit(1)
  return user ?? null
}
