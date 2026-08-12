import { NextResponse } from 'next/server'
import { shapesRepository } from '@/db/repositories/shapesRepository'
import shapesDatabase from '@/lib/geo-ai/data/shapes-data.seed'
import type { ShapeData } from '@/lib/geo-ai/data/types'
import { isPublicPreview } from '@/core/config/appMode'

export const runtime = 'nodejs'

/**
 * GET /api/geo-ai/shapes/showcase
 * Returns the ordered list of visible shapes with their visual params for the 3×3 showcase grid.
 */
export async function GET(): Promise<Response> {
  if (isPublicPreview()) {
    const seed = shapesDatabase as unknown as { shapes: Record<string, ShapeData> }
    const order = [
      'cube', 'cylinder', 'cone',
      'sphere', 'square_pyramid', 'rectangular_prism',
      'triangular_prism', 'triangular_pyramid', 'tetrahedron',
    ]
    const shapes = order.flatMap((shapeKey) => {
      const shape = seed.shapes[shapeKey]
      return shape
        ? [{ shapeKey, nameVi: shape.nameVi, params: shape.fallbackSpec.params ?? {} }]
        : []
    })
    return NextResponse.json({ shapes })
  }

  try {
    const shapes = await shapesRepository.findShowcase()
    return NextResponse.json({ shapes })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[api/geo-ai/shapes/showcase] failed:', error)
    return NextResponse.json(
      { error: message, code: 'SHOWCASE_UNAVAILABLE' },
      { status: 500 },
    )
  }
}
