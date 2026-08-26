import { eq } from 'drizzle-orm'
import { getDb } from '@/db/client'
import { learningUsers, studentProfiles, teacherProfiles } from '@/db/schema'
import { hashPassword } from '@/lib/learningAuth'

type AuditRole = 'admin' | 'teacher' | 'student'

function argument(name: string): string {
  const prefix = `--${name}=`
  const value = process.argv.find((item) => item.startsWith(prefix))?.slice(prefix.length).trim()
  if (!value || value.length < 12) {
    throw new Error(`Thiếu --${name}=... hoặc mật khẩu ngắn hơn 12 ký tự.`)
  }
  return value
}

async function upsertAuditUser(input: {
  username: string
  name: string
  email: string
  password: string
  role: AuditRole
}) {
  const database = getDb()
  if (!database) throw new Error('Database local chưa được cấu hình.')

  const [existing] = await database.select().from(learningUsers)
    .where(eq(learningUsers.username, input.username)).limit(1)
  const passwordHash = hashPassword(input.password)
  if (existing) {
    await database.update(learningUsers).set({
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
      status: 'active',
      passwordVersion: existing.passwordVersion + 1,
      mustChangePassword: 0,
      temporaryPasswordExpiresAt: null,
      archivedAt: null,
      archivedBy: null,
      archiveReason: null,
    }).where(eq(learningUsers.id, existing.id))
    return existing.id
  }

  const id = crypto.randomUUID()
  await database.insert(learningUsers).values({
    id,
    name: input.name,
    username: input.username,
    email: input.email,
    passwordHash,
    role: input.role,
    status: 'active',
    passwordVersion: 1,
    mustChangePassword: 0,
  })
  return id
}

async function main() {
  const databaseUrl = process.env.TURSO_URL?.trim() ?? ''
  if (!databaseUrl.startsWith('file:') || process.env.NODE_ENV === 'production') {
    throw new Error('Script audit chỉ được chạy với TURSO_URL=file:... ngoài production.')
  }

  const adminId = await upsertAuditUser({
    username: 'admin.audit',
    name: 'Quản trị audit',
    email: 'admin.audit@example.invalid',
    password: argument('admin-password'),
    role: 'admin',
  })
  const teacherId = await upsertAuditUser({
    username: 'teacher.audit',
    name: 'Mai audit',
    email: 'teacher.audit@example.invalid',
    password: argument('teacher-password'),
    role: 'teacher',
  })
  const studentId = await upsertAuditUser({
    username: 'student.audit',
    name: 'Học sinh audit',
    email: 'student.audit@example.invalid',
    password: argument('student-password'),
    role: 'student',
  })

  const database = getDb()!
  const [teacherProfile] = await database.select().from(teacherProfiles)
    .where(eq(teacherProfiles.userId, teacherId)).limit(1)
  let teacherCode = teacherProfile?.teacherCode
  if (!teacherCode) {
    const usedCodes = new Set((await database.select({ code: teacherProfiles.teacherCode }).from(teacherProfiles))
      .map((item) => item.code))
    teacherCode = ['7429', '7431', '7433', '7439'].find((candidate) => !usedCodes.has(candidate))
    if (!teacherCode) throw new Error('Không còn mã giáo viên audit dự phòng.')
    await database.insert(teacherProfiles).values({
      userId: teacherId,
      teacherCode,
      teacherTitle: 'co',
      codeStatus: 'active',
    })
  } else {
    await database.update(teacherProfiles).set({
      teacherTitle: 'co',
      codeStatus: 'active',
      updatedAt: Math.floor(Date.now() / 1000),
    }).where(eq(teacherProfiles.userId, teacherId))
  }

  const [studentProfile] = await database.select().from(studentProfiles)
    .where(eq(studentProfiles.userId, studentId)).limit(1)
  if (studentProfile) {
    await database.update(studentProfiles).set({
      teacherId,
      updatedAt: Math.floor(Date.now() / 1000),
    }).where(eq(studentProfiles.userId, studentId))
  } else {
    await database.insert(studentProfiles).values({ userId: studentId, teacherId })
  }

  console.log('Local audit users are ready:', {
    admin: { id: adminId, username: 'admin.audit' },
    teacher: { id: teacherId, username: 'teacher.audit', teacherCode },
    student: { id: studentId, username: 'student.audit' },
  })
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
