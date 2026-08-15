import 'dotenv/config'
import { eq } from 'drizzle-orm'
import { db } from '../src/db/client'
import { learningUsers } from '../src/db/schema'
import { hashPassword } from '../src/lib/learningAuth'

async function createAdminUser() {
  if (!db) {
    console.error('Database not configured')
    process.exit(1)
  }

  const username = (process.env.ADMIN_BOOTSTRAP_USERNAME ?? '').trim().toLowerCase()
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD
  if (username.length < 3 || username.length > 120 || !password || password.length < 6 || password.length > 64) {
    throw new Error('ADMIN_BOOTSTRAP_USERNAME and a 6-64 character ADMIN_BOOTSTRAP_PASSWORD are required.')
  }

  const [existing] = await db.select({ id: learningUsers.id }).from(learningUsers)
    .where(eq(learningUsers.username, username)).limit(1)
  if (existing) {
    console.log('Admin user already exists:', username)
    return
  }

  const adminUser = {
    id: crypto.randomUUID(),
    name: 'Quản trị viên',
    username,
    email: username.includes('@') ? username : `${username}@admin.local.invalid`,
    passwordHash: hashPassword(password),
    role: 'admin' as const,
    status: 'active',
    passwordVersion: 1,
    mustChangePassword: 1,
  }

  await db.insert(learningUsers).values(adminUser)
  console.log('Admin user created:', adminUser.username)
}

await createAdminUser()
