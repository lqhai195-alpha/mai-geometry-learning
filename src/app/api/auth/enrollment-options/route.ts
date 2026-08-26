import { and, asc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isManagementV2WriteEnabled } from '@/core/config/managementV2'
import { consumeRateLimit, requestClientKey } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { classrooms } from '@/db/schema'
import { formatTeacherName, isTeacherTitle } from '@/lib/teacherIdentity'
import { findRegistrationYear } from '@/modules/management/infrastructure/managementV2Repository'
import {
  hashTeacherInviteToken,
  resolveTeacherEnrollmentCredential,
} from '@/modules/identity/infrastructure/teacherInvite'

export const runtime = 'nodejs'
const schema = z.object({
  teacherInvite: z.string().trim().min(4).max(96).optional(),
  teacherCode: z.string().trim().min(4).max(96).optional(),
}).refine((value) => Boolean(value.teacherInvite || value.teacherCode))

export async function POST(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const parsed = schema.safeParse(await request.json().catch(() => null))
  const genericError = { error: 'Mã mời không hợp lệ, đã hết hạn hoặc đã hết lượt sử dụng.' }
  if (!parsed.success) return NextResponse.json(genericError, { status: 404 })
  const credentialValue = parsed.data.teacherInvite ?? parsed.data.teacherCode ?? ''
  const clientKey = requestClientKey(request)
  const rateLimit = await consumeRateLimit({
    key: `enrollment-options:${clientKey}`,
    limit: 12,
    windowMs: 10 * 60 * 1000,
  })
  if (!rateLimit.allowed) return NextResponse.json({ error: 'Vui lòng thử lại sau.' }, { status: 429, headers: { 'Retry-After': String(rateLimit.retryAfterSeconds) } })
  const credentialLimit = await consumeRateLimit({
    key: `enrollment-credential:${hashTeacherInviteToken(credentialValue)}`,
    limit: 30,
    windowMs: 60 * 60 * 1000,
  })
  if (!credentialLimit.allowed) return NextResponse.json({ error: 'Vui lòng thử lại sau.' }, { status: 429, headers: { 'Retry-After': String(credentialLimit.retryAfterSeconds) } })
  const credential = await resolveTeacherEnrollmentCredential({ credential: credentialValue })
  if (!credential) return NextResponse.json(genericError, { status: 404 })
  if (!isManagementV2WriteEnabled()) {
    return NextResponse.json({
      teacher: { displayName: formatTeacherName(credential.teacherName, isTeacherTitle(credential.teacherTitle) ? credential.teacherTitle : null) },
      academicYear: null,
      classrooms: [],
      classSelectionEnabled: false,
    }, { headers: { 'Cache-Control': 'private, no-store' } })
  }
  const year = await findRegistrationYear()
  if (!year) return NextResponse.json({ error: 'Chưa cấu hình năm học đăng ký.', code: 'REGISTRATION_YEAR_NOT_CONFIGURED' }, { status: 503 })
  const eligibleClassrooms = await db.select({
    id: classrooms.id,
    name: classrooms.name,
    gradeLevel: classrooms.gradeLevel,
  }).from(classrooms).where(and(
    eq(classrooms.currentTeacherId, credential.teacherId),
    eq(classrooms.academicYearId, year.id),
    eq(classrooms.status, 'active'),
    eq(classrooms.enrollmentOpen, 1),
    credential.classroomId ? eq(classrooms.id, credential.classroomId) : undefined,
  )).orderBy(asc(classrooms.gradeLevel), asc(classrooms.name))
  if (credential.classroomId && eligibleClassrooms.length === 0) {
    return NextResponse.json(genericError, { status: 404 })
  }
  return NextResponse.json({
    teacher: { displayName: formatTeacherName(credential.teacherName, isTeacherTitle(credential.teacherTitle) ? credential.teacherTitle : null) },
    academicYear: { id: year.id, label: year.label },
    classrooms: eligibleClassrooms,
    classSelectionEnabled: true,
  }, { headers: { 'Cache-Control': 'private, no-store' } })
}
