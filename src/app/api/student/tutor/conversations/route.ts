import { NextResponse } from 'next/server'
import { desc, eq } from 'drizzle-orm'
import { runtimeEnvValue } from '@/core/config/runtimeEnv'
import { db, isDbConfigured } from '@/db/client'
import { aiTutorConversations } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'

export const runtime = 'nodejs'

export async function GET() {
  if (runtimeEnvValue('AI_TUTOR_ENABLED') !== 'true' || !isDbConfigured()) {
    return NextResponse.json({ error: 'Gia sư AI chưa sẵn sàng.' }, { status: 503 })
  }
  const auth = await requireLearningRole('admin')
  if (!auth.ok) return NextResponse.json({ error: 'Bạn cần tài khoản quản trị viên.' }, { status: auth.status })

  try {
    const conversations = await db.select({
      id: aiTutorConversations.id,
      title: aiTutorConversations.title,
      lessonKey: aiTutorConversations.lessonKey,
      sectionId: aiTutorConversations.sectionId,
      createdAt: aiTutorConversations.createdAt,
      updatedAt: aiTutorConversations.updatedAt,
    }).from(aiTutorConversations)
      .where(eq(aiTutorConversations.ownerId, auth.session.id))
      .orderBy(desc(aiTutorConversations.updatedAt))
      .limit(100)
    return NextResponse.json({ conversations }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Chưa tải được lịch sử chat.' }, { status: 503 })
  }
}
