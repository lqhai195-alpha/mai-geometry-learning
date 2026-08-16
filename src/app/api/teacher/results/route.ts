import { NextResponse } from 'next/server'
import { and, desc, eq, inArray } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { classrooms, classroomStudents, learningUsers, studentProfiles, studentSubmissions } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('teacher')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ giáo viên được xem kết quả.' }, { status: auth.status })

  const { searchParams } = new URL(request.url)
  const shapeKey = searchParams.get('shapeKey')

  const memberships = await db
    .select({ studentId: classroomStudents.studentId })
    .from(classroomStudents)
    .innerJoin(classrooms, eq(classroomStudents.classroomId, classrooms.id))
    .innerJoin(studentProfiles, eq(studentProfiles.userId, classroomStudents.studentId))
    .innerJoin(learningUsers, eq(learningUsers.id, classroomStudents.studentId))
    .where(and(
      eq(classrooms.teacherId, auth.session.id),
      eq(classrooms.status, 'active'),
      eq(studentProfiles.teacherId, auth.session.id),
      eq(learningUsers.status, 'active'),
    ))
  const studentIds = Array.from(new Set(memberships.map((membership) => membership.studentId)))
  if (studentIds.length === 0) return NextResponse.json({ results: [] })

  const rows = await db
    .select({
      id: studentSubmissions.id,
      studentId: studentSubmissions.studentId,
      studentName: learningUsers.name,
      studentUsername: learningUsers.username,
      shapeKey: studentSubmissions.shapeKey,
      source: studentSubmissions.source,
      score: studentSubmissions.score,
      total: studentSubmissions.total,
      weakTopics: studentSubmissions.weakTopics,
      selfAssessment: studentSubmissions.selfAssessment,
      createdAt: studentSubmissions.createdAt,
    })
    .from(studentSubmissions)
    .leftJoin(learningUsers, eq(studentSubmissions.studentId, learningUsers.id))
    .where(and(
      inArray(studentSubmissions.studentId, studentIds),
      shapeKey ? eq(studentSubmissions.shapeKey, shapeKey) : undefined,
    ))
    .orderBy(desc(studentSubmissions.createdAt))
    .limit(100)

  return NextResponse.json({
    results: rows.map((row) => ({
      ...row,
      weakTopics: JSON.parse(row.weakTopics || '[]') as string[],
    })),
  })
}
