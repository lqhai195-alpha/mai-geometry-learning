import { eq } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { learningUsers, teacherProfiles, type LearningUserRow } from '@/db/schema'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'
import type { LearningSession } from '../domain/session'

export async function findLearningUserByUsername(username: string) {
  if (!isDbConfigured()) return null
  const [user] = await db
    .select()
    .from(learningUsers)
    .where(eq(learningUsers.username, username.toLowerCase()))
    .limit(1)
  return user ?? null
}

export async function publicUser(
  row: Pick<LearningUserRow, 'id' | 'name' | 'username' | 'role' | 'passwordVersion' | 'mustChangePassword'>,
): Promise<LearningSession> {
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
    role: row.role as LearningSession['role'],
    teacherTitle: normalizedTeacherTitle,
    passwordVersion: row.passwordVersion,
    mustChangePassword: Boolean(row.mustChangePassword),
  }
}
