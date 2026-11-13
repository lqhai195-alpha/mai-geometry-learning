import { NextResponse } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { runtimeEnvValue } from '@/core/config/runtimeEnv'
import { db, isDbConfigured } from '@/db/client'
import { aiTutorConversations } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { CORE_LESSON_KEYS } from '@/modules/curriculum/domain/lesson'
import { canonicalLessonSectionId } from '@/modules/curriculum/domain/cubeLessonJourney'

export const runtime = 'nodejs'

const messageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(12000),
})
const conversationSchema = z.object({
  lessonKey: z.enum(CORE_LESSON_KEYS),
  sectionId: z.string().max(48),
  messages: z.array(messageSchema).min(2).max(40),
})
type Context = { params: Promise<{ id: string }> }

async function authorize(context: Context) {
  const { id } = await context.params
  if (!z.string().uuid().safeParse(id).success) return { error: NextResponse.json({ error: 'Đoạn chat không hợp lệ.' }, { status: 400 }) }
  if (runtimeEnvValue('AI_TUTOR_ENABLED') !== 'true' || !isDbConfigured()) {
    return { error: NextResponse.json({ error: 'Gia sư AI chưa sẵn sàng.' }, { status: 503 }) }
  }
  const auth = await requireLearningRole('admin')
  if (!auth.ok) return { error: NextResponse.json({ error: 'Bạn cần tài khoản quản trị viên.' }, { status: auth.status }) }
  return { id, ownerId: auth.session.id }
}

export async function GET(_request: Request, context: Context) {
  const access = await authorize(context)
  if (access.error) return access.error
  try {
    const [conversation] = await db.select().from(aiTutorConversations)
      .where(and(eq(aiTutorConversations.id, access.id!), eq(aiTutorConversations.ownerId, access.ownerId!))).limit(1)
    if (!conversation) return NextResponse.json({ error: 'Không tìm thấy đoạn chat.' }, { status: 404 })
    return NextResponse.json({ conversation: { ...conversation, messages: JSON.parse(conversation.messagesJson) } }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Chưa tải được đoạn chat.' }, { status: 503 })
  }
}

export async function PUT(request: Request, context: Context) {
  const access = await authorize(context)
  if (access.error) return access.error
  if (Number(request.headers.get('content-length') ?? 0) > 200_000) return NextResponse.json({ error: 'Đoạn chat quá dài.' }, { status: 413 })
  const parsed = conversationSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success || !canonicalLessonSectionId(parsed.data.sectionId)) {
    return NextResponse.json({ error: 'Đoạn chat không hợp lệ.' }, { status: 400 })
  }
  const { messages, lessonKey, sectionId } = parsed.data
  if (messages[0]?.role !== 'user' || messages.at(-1)?.role !== 'assistant') {
    return NextResponse.json({ error: 'Đoạn chat chưa hoàn thành.' }, { status: 400 })
  }
  const now = Math.floor(Date.now() / 1000)
  const title = messages[0].content.slice(0, 66)
  try {
    const [existing] = await db.select({ ownerId: aiTutorConversations.ownerId })
      .from(aiTutorConversations).where(eq(aiTutorConversations.id, access.id!)).limit(1)
    if (existing && existing.ownerId !== access.ownerId) return NextResponse.json({ error: 'Không tìm thấy đoạn chat.' }, { status: 404 })
    if (existing) {
      await db.update(aiTutorConversations).set({ title, lessonKey, sectionId, messagesJson: JSON.stringify(messages), updatedAt: now })
        .where(and(eq(aiTutorConversations.id, access.id!), eq(aiTutorConversations.ownerId, access.ownerId!)))
    } else {
      await db.insert(aiTutorConversations).values({ id: access.id!, ownerId: access.ownerId!, title, lessonKey, sectionId, messagesJson: JSON.stringify(messages), createdAt: now, updatedAt: now })
    }
    return NextResponse.json({ conversation: { id: access.id, title, lessonKey, sectionId, createdAt: now, updatedAt: now } }, { status: existing ? 200 : 201 })
  } catch {
    return NextResponse.json({ error: 'Chưa lưu được đoạn chat.' }, { status: 503 })
  }
}

export async function DELETE(_request: Request, context: Context) {
  const access = await authorize(context)
  if (access.error) return access.error
  try {
    await db.delete(aiTutorConversations)
      .where(and(eq(aiTutorConversations.id, access.id!), eq(aiTutorConversations.ownerId, access.ownerId!)))
    return NextResponse.json({ deleted: true })
  } catch {
    return NextResponse.json({ error: 'Chưa xóa được đoạn chat.' }, { status: 503 })
  }
}
