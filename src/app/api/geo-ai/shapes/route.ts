import { NextResponse } from 'next/server'
import { shapesRepository } from '@/db/repositories/shapesRepository'
import shapesDatabase from '@/lib/geo-ai/data/shapes-data.seed'
import type { ExampleDef, ShapeData } from '@/lib/geo-ai/data/types'
import { isPublicPreview } from '@/core/config/appMode'
import {
  isCurriculumShape,
  normalizeStudentExamples,
  publicCurriculumVersion,
} from '@/lib/geo-ai/data/curriculum'

export const runtime = 'nodejs'

/**
 * GET /api/geo-ai/shapes
 * Public catalog: lightweight shape summaries + all examples + current version.
 * Feeds the frontend cache (shape picker, example library).
 *
 * NOTE: calls the repository directly (not the swallowing serverShapes
 * wrappers) so any Turso/config error surfaces as a JSON 500 with a real
 * message + stack instead of an opaque HTML 500. Revert to serverShapes once
 * the prod issue is resolved if graceful empty-fallback is preferred.
 */
export async function GET(): Promise<Response> {
  if (isPublicPreview()) {
    const seed = shapesDatabase as unknown as {
      shapes: Record<string, ShapeData>
      examples: ExampleDef[]
    }
    const shapes = Object.entries(seed.shapes)
      .filter(([shapeKey]) => isCurriculumShape(shapeKey))
      .map(([shapeKey, shape]) => ({
        shapeKey,
        nameVi: shape.nameVi,
        type: shape.type,
        level: shape.level,
        visible: true,
      }))
    return NextResponse.json({
      shapes,
      examples: normalizeStudentExamples(seed.examples),
      version: publicCurriculumVersion(1),
    })
  }

  try {
    const [shapes, examples, version] = await Promise.all([
      shapesRepository.findAllSummaries(),
      shapesRepository.findAllExamples(),
      shapesRepository.getVersion(),
    ])
    return NextResponse.json({
      shapes: shapes.filter((shape) => isCurriculumShape(shape.shapeKey)),
      examples: normalizeStudentExamples(examples),
      version: publicCurriculumVersion(version),
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('[api/geo-ai/shapes] failed:', error)
    return NextResponse.json(
      { error: message, code: 'SHAPE_CATALOG_UNAVAILABLE' },
      { status: 500 },
    )
  }
}
