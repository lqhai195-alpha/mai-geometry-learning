import { NextResponse } from 'next/server'
import { getLearningSession } from '@/lib/learningAuth'
import { isPublicPreview } from '@/core/config/appMode'

export const runtime = 'nodejs'

export async function GET() {
  if (isPublicPreview()) return NextResponse.json({ user: null, preview: true })
  const user = await getLearningSession()
  return NextResponse.json({ user })
}
