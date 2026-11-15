import { and, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isPublicPreview } from '@/core/config/appMode'
import { consumeRateLimit } from '@/core/security/rateLimit'
import { db, isDbConfigured } from '@/db/client'
import { adminAuditEvents, learningUsers, teacherProfiles } from '@/db/schema'
import { invalidateLearningSessionCache, publicUser, requireLearningRole, setLearningCookie } from '@/lib/learningAuth'
import { normalizeTeacherName } from '@/lib/teacherIdentity'

export const runtime = 'nodejs'

const identitySchema = z.object({
  name: z.string().trim().min(2).max(80),
  teacherTitle: z.enum(['thay', 'co']).optional(),
}).strict()

class ProfileNotFoundError extends Error {}

export async function PATCH(request: Request) {
  if (isPublicPreview()) return NextResponse.json({ error: 'Bản xem trước không lưu hồ sơ.' }, { status: 403 })
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần đăng nhập để sửa hồ sơ.' }, { status: auth.status })
  if (auth.session.role !== 'teacher' && auth.session.role !== 'student') {
    return NextResponse.json({ error: 'Tài khoản này không thể sửa hồ sơ tại đây.' }, { status: 403 })
  }
  if (Number(request.headers.get('content-length') ?? 0) > 4096) {
    return NextResponse.json({ error: 'Thông tin quá dài.' }, { status: 413 })
  }
  const parsed = identitySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success || auth.session.role === 'teacher' && !parsed.data.teacherTitle
    || auth.session.role === 'student' && parsed.data.teacherTitle !== undefined) {
    return NextResponse.json({ error: 'Họ tên hoặc danh xưng chưa hợp lệ.' }, { status: 400 })
  }
  const name = (auth.session.role === 'teacher' ? normalizeTeacherName(parsed.data.name) : parsed.data.name)
    .replace(/\s+/g, ' ').trim()
  if (name.length < 2 || name.length > 80 || !/\p{L}/u.test(name)) {
    return NextResponse.json({ error: 'Họ tên cần từ 2 đến 80 ký tự và có chữ cái.' }, { status: 400 })
  }

  const rate = await consumeRateLimit({ key: `profile-identity:${auth.session.id}`, limit: 20, windowMs: 60 * 60 * 1000 })
  if (!rate.allowed) {
    return NextResponse.json({ error: 'Bạn đã cập nhật hồ sơ quá nhiều lần. Vui lòng thử lại sau.' }, {
      status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) },
    })
  }

  try {
    const updated = await db.transaction(async (tx) => {
      const [user] = await tx.update(learningUsers).set({ name })
        .where(and(eq(learningUsers.id, auth.session.id), eq(learningUsers.role, auth.session.role), eq(learningUsers.status, 'active')))
        .returning()
      if (!user) throw new ProfileNotFoundError()
      if (auth.session.role === 'teacher') {
        const [profile] = await tx.update(teacherProfiles).set({ teacherTitle: parsed.data.teacherTitle!, updatedAt: Math.floor(Date.now() / 1000) })
          .where(eq(teacherProfiles.userId, user.id)).returning({ userId: teacherProfiles.userId })
        if (!profile) throw new ProfileNotFoundError()
      }
      await tx.insert(adminAuditEvents).values({
        id: crypto.randomUUID(), actorId: user.id, targetUserId: user.id,
        action: 'profile_identity_updated',
        metadata: JSON.stringify({ role: auth.session.role, teacherTitleChanged: auth.session.role === 'teacher' && parsed.data.teacherTitle !== auth.session.teacherTitle }),
      })
      return user
    })
    invalidateLearningSessionCache(updated.id)
    const user = await publicUser(updated)
    await setLearningCookie(user)
    return NextResponse.json({ user }, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof ProfileNotFoundError) return NextResponse.json({ error: 'Không tìm thấy hồ sơ đang hoạt động.' }, { status: 404 })
    return NextResponse.json({ error: 'Chưa lưu được hồ sơ. Vui lòng thử lại.' }, { status: 503 })
  }
}
