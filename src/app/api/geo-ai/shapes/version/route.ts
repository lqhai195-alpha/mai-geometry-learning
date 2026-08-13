import { NextResponse } from 'next/server'
import { shapesRepository } from '@/db/repositories/shapesRepository'
import { isPublicPreview } from '@/core/config/appMode'
import { publicCurriculumVersion } from '@/lib/geo-ai/data/curriculum'

export const runtime = 'nodejs'

/** GET /api/geo-ai/shapes/version → cheap freshness check for the frontend cache. */
export async function GET(): Promise<Response> {
  if (isPublicPreview()) {
    return NextResponse.json({ version: publicCurriculumVersion(1) })
  }

  try {
    const version = await shapesRepository.getVersion()
    return NextResponse.json({ version: publicCurriculumVersion(version) })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[api/geo-ai/shapes/version] failed:', error)
    return NextResponse.json(
      { error: message, code: 'SHAPE_VERSION_UNAVAILABLE' },
      { status: 500 },
    )
  }
}
