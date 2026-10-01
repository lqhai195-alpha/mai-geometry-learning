import { NextResponse } from 'next/server'
import { getLearningSession } from '@/lib/learningAuth'
import { loadManagementOverviewForActor } from '@/modules/identity/application/managementQueries'

export const runtime = 'nodejs'

export async function GET() {
  try {
    const result = await loadManagementOverviewForActor(await getLearningSession())
    return result.ok
      ? NextResponse.json({ overview: result.value })
      : NextResponse.json({ error: result.error }, { status: result.status })
  } catch (error) {
    console.error('[management] overview failed:', error)
    return NextResponse.json({ error: 'Không tải được dữ liệu quản lý.' }, { status: 500 })
  }
}
