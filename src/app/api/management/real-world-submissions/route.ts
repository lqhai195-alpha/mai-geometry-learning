import { NextResponse } from 'next/server'
import { desc, eq, inArray } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { learningUsers, realWorldProblemComments, realWorldProblems, realWorldProblemSubmissions } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'

export const runtime = 'nodejs'

export async function GET() {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok || !['admin', 'teacher'].includes(auth.session.role)) {
    return NextResponse.json({ error: 'Bạn không có quyền xem bài làm.' }, { status: auth.ok ? 403 : auth.status })
  }

  try {
    const submissions = await db.select({
      id: realWorldProblemSubmissions.id,
      studentId: realWorldProblemSubmissions.studentId,
      studentName: learningUsers.name,
      problemId: realWorldProblems.id,
      prompt: realWorldProblems.prompt,
      lessonKey: realWorldProblems.lessonKey,
      teacherId: realWorldProblems.teacherId,
      submittedAt: realWorldProblemSubmissions.submittedAt,
      updatedAt: realWorldProblemSubmissions.updatedAt,
    }).from(realWorldProblemSubmissions)
      .innerJoin(realWorldProblems, eq(realWorldProblemSubmissions.problemId, realWorldProblems.id))
      .innerJoin(learningUsers, eq(realWorldProblemSubmissions.studentId, learningUsers.id))
      .where(auth.session.role === 'teacher' ? eq(realWorldProblems.teacherId, auth.session.id) : undefined)
      .orderBy(desc(realWorldProblemSubmissions.updatedAt), desc(realWorldProblemSubmissions.id))

    if (submissions.length === 0) return NextResponse.json({ submissions: [] })
    const [comments, teachers] = await Promise.all([
      db.select({ submissionId: realWorldProblemComments.submissionId, authorRole: learningUsers.role })
        .from(realWorldProblemComments)
        .innerJoin(learningUsers, eq(realWorldProblemComments.authorId, learningUsers.id))
        .where(inArray(realWorldProblemComments.submissionId, submissions.map((item) => item.id))),
      db.select({ id: learningUsers.id, name: learningUsers.name }).from(learningUsers)
        .where(inArray(learningUsers.id, [...new Set(submissions.map((item) => item.teacherId))])),
    ])
    const commentCounts = new Map<string, { total: number; teacher: number }>()
    for (const comment of comments) {
      const count = commentCounts.get(comment.submissionId) ?? { total: 0, teacher: 0 }
      count.total += 1
      if (comment.authorRole === 'teacher') count.teacher += 1
      commentCounts.set(comment.submissionId, count)
    }
    const teacherNames = new Map(teachers.map((item) => [item.id, item.name]))
    return NextResponse.json({ submissions: submissions.map((item) => ({
      ...item,
      teacherName: teacherNames.get(item.teacherId) ?? 'Giáo viên',
      commentCount: commentCounts.get(item.id)?.total ?? 0,
      teacherCommentCount: commentCounts.get(item.id)?.teacher ?? 0,
    })) })
  } catch (error) {
    console.error('[management] real-world submissions failed:', error)
    return NextResponse.json({ error: 'Chưa tải được danh sách bài làm.' }, { status: 500 })
  }
}
