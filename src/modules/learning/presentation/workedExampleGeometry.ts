import { GeometryEngine } from '@/lib/geo-ai/geometry-engine'
import type { CoreLesson, GuidedExample } from '@/modules/curriculum/domain/lesson'
import type { GeometryModel, GeometrySpec } from '@/types/geo-ai'

export function workedExampleGeometrySpec(lesson: CoreLesson, example: GuidedExample): GeometrySpec {
  const params = { ...lesson.defaultSpec.params, ...example.params }
  if (lesson.key === 'rectangular_prism') {
    params.c = example.params.c ?? example.params.h ?? lesson.defaultSpec.params.c ?? lesson.defaultSpec.params.h ?? 1
    delete params.h
  }
  return { ...lesson.defaultSpec, params }
}

export function buildWorkedExampleGeometry(lesson: CoreLesson, example: GuidedExample): GeometryModel {
  return GeometryEngine.build(workedExampleGeometrySpec(lesson, example))
}
