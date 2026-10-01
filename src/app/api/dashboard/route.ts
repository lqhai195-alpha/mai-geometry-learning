import { NextResponse } from 'next/server'
import { getLearningSession } from '@/lib/learningAuth'
import { getDashboardForSession } from '@/modules/classroom/application/dashboardService'

export const runtime = 'nodejs'

export async function GET() {
  const dashboard = await getDashboardForSession(await getLearningSession())
  if (!dashboard) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  return NextResponse.json({ dashboard })
}
