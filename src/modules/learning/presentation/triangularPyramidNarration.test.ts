import { describe, expect, it } from 'vitest'
import { GeometryEngine } from '@/lib/geo-ai/geometry-engine'
import { getLessonFormulaNarration } from './formulaNarrationRegistry'
import { displayLessonGeometryLabel, getLessonGeometryNarration } from './geometryNarrationRegistry'
import { getPolyhedronLessonProfile, isPolyhedronLessonKey } from './polyhedronLessonProfile'
import { missingTriangularPyramidNarrations } from './triangularPyramidNarration'

describe('triangular pyramid presentation registries', () => {
  const model = GeometryEngine.build({ shape: 'triangular_pyramid', vertices: [], params: { a: 5, h: 4 }, conditions: [] })

  it('covers structural and auxiliary geometry narration', () => {
    expect(missingTriangularPyramidNarrations(model)).toEqual([])
    expect(getLessonGeometryNarration('triangular_pyramid', 'SO', 'edge')?.audioSrc)
      .toBe('/audio/triangular_pyramid/v2/edge-so.mp3')
    expect(getLessonGeometryNarration('triangular_pyramid', 'H', 'vertex')?.audioSrc)
      .toBe('/audio/triangular_pyramid/v3/vertex-h.mp3')
    expect(displayLessonGeometryLabel('triangular_pyramid', 'SH')).toBe('SH')
  })

  it('registers the pyramid profile and formula narration', () => {
    expect(isPolyhedronLessonKey('triangular_pyramid')).toBe(true)
    expect(getPolyhedronLessonProfile('triangular_pyramid')?.volumeVisualization).toBe('one-third-comparison')
    expect(getLessonFormulaNarration('triangular_pyramid', 'volume')?.audioSrc)
      .toBe('/audio/triangular_pyramid/v4/formulas/volume.mp3')
  })
})
