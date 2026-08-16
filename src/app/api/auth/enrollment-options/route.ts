import { and, asc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isManagementV2WriteEnabled } from '@/core/config/managementV2'
import { consumeRateLimit, requestClientKey } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { classrooms, learningUsers, teacherProfiles } from '@/db/schema'
import { isTeacherCode, normalizeTeacherCode } from '@/lib/studentAccount'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'
import { findRegistrationYear } from '@/modules/management/infrastructure/managementV2Repository'

export const runtime = 'nodejs'
const schema = z.object({ teacherCode: z.string().min(4).max(8) })

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Mã giáo viên không hợp lệ.' }, { status: 400 })
  const teacherCode = normalizeTeacherCode(parsed.data.teacherCode)
  if (!isTeacherCode(teacherCode)) return NextResponse.json({ error: 'Mã giáo viên không hợp lệ.' }, { status: 400 })
  const rateLimit = await consumeRateLimit({
    key: `enrollment-options:${requestClientKey(request)}:${teacherCode}`,
    limit: 30,
    windowMs: 60 * 60 * 1000,
  })
  if (!rateLimit.allowed) return NextResponse.json({ error: 'Vui lòng thử lại sau.' }, { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } })
  const [teacher] = await db.select({
    id: learningUsers.id,
    name: learningUsers.name,
    title: teacherProfiles.teacherTitle,
  }).from(teacherProfiles)
    .innerJoin(learningUsers, eq(learningUsers.id, teacherProfiles.userId))
    .where(and(
      eq(teacherProfiles.teacherCode, teacherCode),
      eq(teacherProfiles.codeStatus, 'active'),
      eq(learningUsers.role, 'teacher'),
      eq(learningUsers.status, 'active'),
    )).limit(1)
  if (!teacher) return NextResponse.json({ error: 'Mã giáo viên không tồn tại hoặc đã ngừng sử dụng.' }, { status: 404 })
  if (!isManagementV2WriteEnabled()) {
    return NextResponse.json({
      teacher: { displayName: formatTeacherName(teacher.name, isTeacherTitle(teacher.title) ? teacher.title : null) },
      academicYear: null,
      classrooms: [],
      classSelectionEnabled: false,
    }, { headers: { 'Cache-Control': 'private, max-age=30' } })
  }
  const year = await findRegistrationYear()
  if (!year) return NextResponse.json({ error: 'Chưa cấu hình năm học đăng ký.', code: 'REGISTRATION_YEAR_NOT_CONFIGURED' }, { status: 503 })
  const eligibleClassrooms = await db.select({
    id: classrooms.id,
    name: classrooms.name,
    gradeLevel: classrooms.gradeLevel,
  }).from(classrooms).where(and(
    eq(classrooms.currentTeacherId, teacher.id),
    eq(classrooms.academicYearId, year.id),
    eq(classrooms.status, 'active'),
    eq(classrooms.enrollmentOpen, 1),
  )).orderBy(asc(classrooms.gradeLevel), asc(classrooms.name))
  return NextResponse.json({
    teacher: { displayName: formatTeacherName(teacher.name, isTeacherTitle(teacher.title) ? teacher.title : null) },
    academicYear: { id: year.id, label: year.label },
    classrooms: eligibleClassrooms,
    classSelectionEnabled: true,
  }, { headers: { 'Cache-Control': 'private, max-age=30' } })
}
