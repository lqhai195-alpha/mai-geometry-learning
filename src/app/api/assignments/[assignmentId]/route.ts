import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { isManagementV2ReadEnabled } from '@/core/config/managementV2'
import { db, isDbConfigured } from '@/db/client'
import { assignments, classrooms } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'

export const runtime = 'nodejs'

export async function PATCH(request: Request, context: { params: Promise<{ assignmentId: string }> }) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole('teacher')
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ giáo viên được thay đổi bài giao.' }, { status: auth.status })
  const parsed = z.object({ status: z.enum(['published', 'archived']) }).safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Trạng thái bài giao không hợp lệ.' }, { status: 400 })
  const { assignmentId } = await context.params
  const [row] = await db.select({ id: assignments.id, classroomStatus: classrooms.status }).from(assignments)
    .innerJoin(classrooms, eq(assignments.classroomId, classrooms.id))
    .where(and(eq(assignments.id, assignmentId), eq(assignments.teacherId, auth.session.id), isManagementV2ReadEnabled() ? eq(classrooms.currentTeacherId, auth.session.id) : eq(classrooms.teacherId, auth.session.id)))
    .limit(1)
  if (!row) return NextResponse.json({ error: 'Không tìm thấy bài giao thuộc tài khoản này.' }, { status: 404 })
  if (parsed.data.status === 'published' && row.classroomStatus !== 'active') {
    return NextResponse.json({ error: 'Chỉ có thể giao bài cho lớp đang hoạt động.' }, { status: 409 })
  }
  const now = Math.floor(Date.now() / 1000)
  await db.update(assignments).set({ status: parsed.data.status, updatedAt: now, archivedAt: parsed.data.status === 'archived' ? now : null })
    .where(eq(assignments.id, assignmentId))
  return NextResponse.json({ assignment: { id: assignmentId, status: parsed.data.status } })
}
