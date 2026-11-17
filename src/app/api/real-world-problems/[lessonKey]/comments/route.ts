import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { isPublicPreview } from '@/core/config/appMode'
import { db, isDbConfigured } from '@/db/client'
import { realWorldProblemComments, realWorldProblems, realWorldProblemSubmissions } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { currentStudentClassroomId } from '@/modules/classroom/infrastructure/studentClassAccess'
import { isCoreLessonKey } from '@/modules/curriculum/domain/lesson'
import { listStudentProblems } from '@/modules/real-world-problem/infrastructure/problemAccess'

export const runtime = 'nodejs'

export async function POST(request: Request, context: { params: Promise<{ lessonKey: string }> }) {
  const { lessonKey } = await context.params
  if (!isCoreLessonKey(lessonKey)) return NextResponse.json({ error: 'Không tìm thấy hình khối.' }, { status: 404 })
  if (isPublicPreview()) return NextResponse.json({ error: 'Bản xem trước không lưu bình luận.' }, { status: 403 })
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: auth.status })
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  if (auth.session.role !== 'teacher' && auth.session.role !== 'student') {
    return NextResponse.json({ error: 'Tài khoản này không thể bình luận.' }, { status: 403 })
  }
  const payload = await request.json().catch(() => null)
  const submissionId = typeof payload?.submissionId === 'string' ? payload.submissionId : ''
  const body = typeof payload?.body === 'string' ? payload.body.trim() : ''
  const assignmentId = typeof payload?.assignmentId === 'string' ? payload.assignmentId : null
  if (!submissionId || !body || body.length > 1200) {
    return NextResponse.json({ error: 'Bình luận cần từ 1 đến 1.200 ký tự.' }, { status: 400 })
  }
  const [target] = await db.select({
    teacherId: realWorldProblems.teacherId,
    problemId: realWorldProblems.id,
    studentId: realWorldProblemSubmissions.studentId,
    classroomId: realWorldProblemSubmissions.classroomIdAtSubmission,
  })
    .from(realWorldProblemSubmissions)
    .innerJoin(realWorldProblems, eq(realWorldProblemSubmissions.problemId, realWorldProblems.id))
    .where(and(eq(realWorldProblemSubmissions.id, submissionId), eq(realWorldProblems.lessonKey, lessonKey)))
    .limit(1)
  if (!target) return NextResponse.json({ error: 'Không tìm thấy bài làm.' }, { status: 404 })
  if (auth.session.role === 'teacher' && target.teacherId !== auth.session.id) {
    return NextResponse.json({ error: 'Không tìm thấy bài làm.' }, { status: 404 })
  }
  if (auth.session.role === 'student') {
    const access = await listStudentProblems(auth.session.id, lessonKey, assignmentId)
    if (access.forbidden || !access.problems.some((problem) => problem.id === target.problemId)) {
      return NextResponse.json({ error: 'Không tìm thấy bài làm.' }, { status: 404 })
    }
    const [viewerClassroomId, authorClassroomId] = await Promise.all([
      currentStudentClassroomId(auth.session.id),
      target.studentId === auth.session.id ? Promise.resolve(null) : currentStudentClassroomId(target.studentId),
    ])
    if (target.studentId !== auth.session.id && (!viewerClassroomId || target.classroomId !== viewerClassroomId || authorClassroomId !== viewerClassroomId)) {
      return NextResponse.json({ error: 'Không tìm thấy bài làm.' }, { status: 404 })
    }
  }
  await db.insert(realWorldProblemComments).values({
    id: crypto.randomUUID(), submissionId, authorId: auth.session.id, body,
    createdAt: Math.floor(Date.now() / 1000),
  })
  return NextResponse.json({ saved: true }, { status: 201 })
}
