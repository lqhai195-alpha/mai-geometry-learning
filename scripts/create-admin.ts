import 'dotenv/config'
import { db } from '../src/db/client'
import { learningUsers } from '../src/db/schema'
import { hashPassword } from '../src/lib/learningAuth'

async function createAdminUser() {
  if (!db) {
    console.error('Database not configured')
    process.exit(1)
  }

  const adminUser = {
    id: crypto.randomUUID(),
    name: 'Admin User',
    email: 'admin@example.com',
    passwordHash: hashPassword('admin123'),
    role: 'admin' as const,
  }

  try {
    await db.insert(learningUsers).values(adminUser)
    console.log('✅ Admin user created:', adminUser.email)
  } catch (error) {
    console.error('❌ Error creating admin user:', error)
  }
}

createAdminUser()
