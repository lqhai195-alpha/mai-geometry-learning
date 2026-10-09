import { GeometryEngine } from '@/lib/geo-ai/geometry-engine'
import type { CoreLesson, GuidedExample } from '@/modules/curriculum/domain/lesson'
import type { GeometryModel, GeometrySpec } from '@/types/geo-ai'

export function workedExampleGeometrySpec(lesson: CoreLesson, example: GuidedExample): GeometrySpec {
  const params = { ...lesson.defaultSpec.params, ...example.params }
  if (lesson.key === 'rectangular_prism') {
    params.c = example.params.c ?? example.params.h ?? lesson.defaultSpec.params.c ?? lesson.defaultSpec.params.h ?? 1
    delete params.h
  }
  if (lesson.key === 'triangular_prism') {
    // These examples supply the actual triangle sides, so the 3D base matches
    // the isosceles calendar and right-triangle wheel chock.
    params.a = example.params.a
    params.b = example.params.b
    if (example.params.c !== undefined) params.c = example.params.c
    else delete params.c
  }
  if (lesson.key === 'quadrilateral_prism') {
    if (example.id === 'quadrilateral-prism-example-rhombus-area') {
      return { ...lesson.defaultSpec, baseShape: 'rhombus', params }
    }
    if (example.id === 'quadrilateral-prism-example-trapezoid-volume') {
      return { ...lesson.defaultSpec, baseShape: 'trapezoid', params }
    }
  }
  if (lesson.key === 'triangular_pyramid' && typeof example.params.d === 'number') {
    // d is the face slant height in the source exercise; the renderer needs h.
    const apothem = (params.a ?? 1) / (2 * Math.sqrt(3))
    params.h = Math.sqrt(Math.max(0.01, example.params.d ** 2 - apothem ** 2))
  }
  if (example.id === 'square-pyramid-example-a25-h27-volume') params.unit = 'mm'
  if (example.id === 'cylinder-example-water-tank-area-volume') params.unit = 'm'
  return { ...lesson.defaultSpec, params }
}

export function buildWorkedExampleGeometry(lesson: CoreLesson, example: GuidedExample): GeometryModel {
  return GeometryEngine.build(workedExampleGeometrySpec(lesson, example))
}
