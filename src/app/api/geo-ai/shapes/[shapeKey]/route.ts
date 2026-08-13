import { NextResponse } from 'next/server'
import { getShapeRecord, getShapesVersion } from '@/lib/geo-ai/data/serverShapes'
import { recordFromModel, specFromFallback } from '@/db/shapeRecord'
import { GeometryEngine } from '@/lib/geo-ai/geometry-engine'
import shapesDatabase from '@/lib/geo-ai/data/shapes-data.seed'
import type { ExampleDef, ShapeData } from '@/lib/geo-ai/data/types'
import { isPublicPreview } from '@/core/config/appMode'
import {
  isCurriculumShape,
  normalizeStudentExamples,
  publicCurriculumVersion,
} from '@/lib/geo-ai/data/curriculum'

export const runtime = 'nodejs'

type Ctx = { params: Promise<{ shapeKey: string }> }

/**
 * GET /api/geo-ai/shapes/[shapeKey]
 * Public: full ShapeRecord (Turso, file fallback) + version stamp.
 */
export async function GET(_request: Request, ctx: Ctx): Promise<Response> {
  const { shapeKey } = await ctx.params
  if (!isCurriculumShape(shapeKey)) {
    return NextResponse.json({ error: 'Không tìm thấy hình trong chương trình Khối 7–9' }, { status: 404 })
  }
  if (isPublicPreview()) {
    const seed = shapesDatabase as unknown as {
      shapes: Record<string, ShapeData>
      examples: ExampleDef[]
    }
    const shape = seed.shapes[shapeKey]
    if (!shape) return NextResponse.json({ error: 'Không tìm thấy hình' }, { status: 404 })
    const examples = normalizeStudentExamples(seed.examples)
      .filter((example) => example.shapeKey === shapeKey)
    const model = GeometryEngine.build(specFromFallback(shape.fallbackSpec))
    return NextResponse.json({
      record: recordFromModel(shapeKey, shape, model, examples),
      version: publicCurriculumVersion(1),
    })
  }

  try {
    const [record, version] = await Promise.all([getShapeRecord(shapeKey), getShapesVersion()])
    if (!record) return NextResponse.json({ error: 'Không tìm thấy hình' }, { status: 404 })
    return NextResponse.json({
      record: { ...record, examples: normalizeStudentExamples(record.examples) },
      version: publicCurriculumVersion(version),
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Lỗi không xác định'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
