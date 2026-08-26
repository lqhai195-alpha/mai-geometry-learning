import { createClient, type Client } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import * as schema from '@/db/schema'

const state = vi.hoisted(() => ({ database: null as unknown }))

vi.mock('@/db/client', () => ({
  get db() {
    return state.database
  },
  getDb: () => state.database,
  isDbConfigured: () => Boolean(state.database),
}))

let client: Client
let database: ReturnType<typeof drizzle<typeof schema>>

describe('teacher exercise tenant access', () => {
  beforeAll(async () => {
    client = createClient({ url: 'file::memory:' })
    database = drizzle(client, { schema })
    await migrate(database, { migrationsFolder: './drizzle' })
    state.database = database

    await database.insert(schema.learningUsers).values([
      { id: 'teacher-a', name: 'Teacher A', username: 'teacher.a', email: 'teacher-a@example.invalid', passwordHash: 'hash', role: 'teacher' },
      { id: 'teacher-b', name: 'Teacher B', username: 'teacher.b', email: 'teacher-b@example.invalid', passwordHash: 'hash', role: 'teacher' },
      { id: 'student-a', name: 'Student A', username: 'student.a', email: 'student-a@example.invalid', passwordHash: 'hash', role: 'student' },
      { id: 'student-b', name: 'Student B', username: 'student.b', email: 'student-b@example.invalid', passwordHash: 'hash', role: 'student' },
    ])
    await database.insert(schema.academicYears).values({
      id: 'year-1',
      label: '2026-2027',
      startAt: 1,
      endAt: 2,
      status: 'active',
      createdBy: 'teacher-a',
    })
    await database.insert(schema.classrooms).values([
      { id: 'class-a', teacherId: 'teacher-a', currentTeacherId: 'teacher-a', name: 'Class A', normalizedName: 'class a', academicYearId: 'year-1', status: 'active' },
      { id: 'class-b', teacherId: 'teacher-b', currentTeacherId: 'teacher-b', name: 'Class B', normalizedName: 'class b', academicYearId: 'year-1', status: 'active' },
    ])
    await database.insert(schema.classroomMemberships).values([
      { id: 'membership-a', classroomId: 'class-a', studentId: 'student-a', academicYearId: 'year-1', status: 'active', isPrimary: 1, joinedAt: 1, membershipSource: 'test' },
      { id: 'membership-b', classroomId: 'class-b', studentId: 'student-b', academicYearId: 'year-1', status: 'active', isPrimary: 1, joinedAt: 1, membershipSource: 'test' },
    ])
    await database.insert(schema.teacherExercises).values([
      { id: '11111111-1111-4111-8111-111111111111', teacherId: 'teacher-a', shapeKey: 'cube', title: 'Exercise A', questionType: 'choice', prompt: 'A?', options: '["1","2","3","4"]', answer: '1', topic: 'recognition' },
      { id: '22222222-2222-4222-8222-222222222222', teacherId: 'teacher-b', shapeKey: 'cube', title: 'Exercise B', questionType: 'choice', prompt: 'B?', options: '["1","2","3","4"]', answer: '2', topic: 'recognition' },
    ])
  })

  afterAll(async () => {
    state.database = null
    client.close()
  })

  it('lists and opens only exercises authored by the student current teacher', async () => {
    const {
      getStudentTeacherExerciseAccess,
      listStudentTeacherExerciseAccess,
    } = await import('./teacherExerciseAccess')

    const visible = await listStudentTeacherExerciseAccess({ studentId: 'student-a', shapeKey: 'cube' })
    expect(visible.map((item) => item.exercise.id)).toEqual(['11111111-1111-4111-8111-111111111111'])
    await expect(getStudentTeacherExerciseAccess({
      studentId: 'student-a',
      shapeKey: 'cube',
      exerciseId: '11111111-1111-4111-8111-111111111111',
    })).resolves.toMatchObject({ teacherId: 'teacher-a', classroomId: 'class-a' })
    await expect(getStudentTeacherExerciseAccess({
      studentId: 'student-a',
      shapeKey: 'cube',
      exerciseId: '22222222-2222-4222-8222-222222222222',
    })).resolves.toBeNull()
  })
})
