import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createClient, type Client } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import * as schema from '@/db/schema'

describe('management schema invariant indexes', () => {
  let directory: string
  let client: Client
  let database: ReturnType<typeof drizzle<typeof schema>>

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'mai-management-schema-'))
    client = createClient({ url: `file:${join(directory, 'schema.db')}` })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })

    await database.insert(schema.learningUsers).values([
      { id: 'admin', name: 'Admin', username: 'admin', email: 'admin@example.invalid', passwordHash: 'x', role: 'admin' },
      { id: 'teacher-1', name: 'Teacher 1', username: 'teacher-1', email: 'teacher-1@example.invalid', passwordHash: 'x', role: 'teacher' },
      { id: 'teacher-2', name: 'Teacher 2', username: 'teacher-2', email: 'teacher-2@example.invalid', passwordHash: 'x', role: 'teacher' },
      { id: 'student', name: 'Student', username: 'student', email: 'student@example.invalid', passwordHash: 'x', role: 'student' },
    ])
  })

  afterEach(async () => {
    client.close()
    await rm(directory, { recursive: true, force: true }).catch(() => undefined)
  })

  it('allows only one registration year', async () => {
    await database.insert(schema.academicYears).values({
      id: 'year-1', label: '2026-2027', startAt: 1, endAt: 2,
      status: 'active', registrationOpen: 1, createdBy: 'admin',
    })

    await expect(database.insert(schema.academicYears).values({
      id: 'year-2', label: '2027-2028', startAt: 3, endAt: 4,
      status: 'planning', registrationOpen: 1, createdBy: 'admin',
    })).rejects.toThrow()
  })

  it('allows only one active academic year even when registration is closed', async () => {
    await database.insert(schema.academicYears).values({
      id: 'year-1', label: '2026-2027', startAt: 1, endAt: 2,
      status: 'active', registrationOpen: 0, createdBy: 'admin',
    })
    await expect(database.insert(schema.academicYears).values({
      id: 'year-2', label: '2027-2028', startAt: 3, endAt: 4,
      status: 'active', registrationOpen: 0, createdBy: 'admin',
    })).rejects.toThrow()
  })

  it('allows only one current owner period per classroom', async () => {
    await database.insert(schema.academicYears).values({
      id: 'year-1', label: '2026-2027', startAt: 1, endAt: 2,
      status: 'active', createdBy: 'admin',
    })
    await database.insert(schema.classrooms).values({
      id: 'class-1', teacherId: 'teacher-1', currentTeacherId: 'teacher-1',
      academicYearId: 'year-1', name: '8A', normalizedName: '8a', gradeLevel: 8, status: 'active',
    })
    await database.insert(schema.classroomTeacherAssignments).values({
      id: 'owner-1', classroomId: 'class-1', teacherId: 'teacher-1',
      startedAt: 1, changeReason: 'created', changedBy: 'admin',
    })

    await expect(database.insert(schema.classroomTeacherAssignments).values({
      id: 'owner-2', classroomId: 'class-1', teacherId: 'teacher-2',
      startedAt: 2, changeReason: 'invalid-overlap', changedBy: 'admin',
    })).rejects.toThrow()
  })

  it('allows only one active primary class per student and academic year', async () => {
    await database.insert(schema.academicYears).values({
      id: 'year-1', label: '2026-2027', startAt: 1, endAt: 2,
      status: 'active', createdBy: 'admin',
    })
    await database.insert(schema.classrooms).values([
      {
        id: 'class-1', teacherId: 'teacher-1', currentTeacherId: 'teacher-1',
        academicYearId: 'year-1', name: '8A', normalizedName: '8a', gradeLevel: 8, status: 'active',
      },
      {
        id: 'class-2', teacherId: 'teacher-1', currentTeacherId: 'teacher-1',
        academicYearId: 'year-1', name: '8B', normalizedName: '8b', gradeLevel: 8, status: 'active',
      },
    ])
    await database.insert(schema.classroomMemberships).values({
      id: 'membership-1', classroomId: 'class-1', studentId: 'student', academicYearId: 'year-1',
      joinedAt: 1, membershipSource: 'teacher_assignment', addedBy: 'teacher-1',
    })

    await expect(database.insert(schema.classroomMemberships).values({
      id: 'membership-2', classroomId: 'class-2', studentId: 'student', academicYearId: 'year-1',
      joinedAt: 2, membershipSource: 'teacher_assignment', addedBy: 'teacher-1',
    })).rejects.toThrow()
  })
})
