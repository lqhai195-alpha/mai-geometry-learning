import { describe, expect, it } from 'vitest'
import { GeometryEngine } from '@/lib/geo-ai/geometry-engine'
import { getLessonFormulaNarration } from './formulaNarrationRegistry'
import { displayLessonGeometryLabel, getLessonGeometryNarration } from './geometryNarrationRegistry'
import { getPolyhedronLessonProfile, isPolyhedronLessonKey } from './polyhedronLessonProfile'
import { missingSquarePyramidNarrations } from './squarePyramidNarration'

describe('square pyramid presentation registries', () => {
  const model = GeometryEngine.build({ shape: 'square_pyramid', vertices: [], params: { a: 5, h: 4 }, conditions: [] })

  it('covers structural and auxiliary geometry narration', () => {
    expect(missingSquarePyramidNarrations(model)).toEqual([])
    expect(getLessonGeometryNarration('square_pyramid', 'SO', 'edge')?.audioSrc)
      .toBe('/audio/square_pyramid/v2/edge-so.mp3')
    expect(displayLessonGeometryLabel('square_pyramid', 'SH')).toBe('SH')
  })

  it('registers the pyramid profile and formula narration', () => {
    expect(isPolyhedronLessonKey('square_pyramid')).toBe(true)
    expect(getPolyhedronLessonProfile('square_pyramid')?.volumeVisualization).toBe('one-third-comparison')
    expect(getLessonFormulaNarration('square_pyramid', 'volume')?.audioSrc)
      .toBe('/audio/square_pyramid/v4/formulas/volume.mp3')
  })
})
