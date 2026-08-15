import { describe, expect, it } from 'vitest'
import { GeometryEngine } from '@/lib/geo-ai/geometry-engine'
import { getLessonFormulaNarration } from './formulaNarrationRegistry'
import { displayLessonGeometryLabel, getLessonGeometryNarration } from './geometryNarrationRegistry'
import { getInteractiveLessonProfile, isInteractiveLessonKey } from './interactiveLessonProfile'
import { missingCylinderNarrations } from './cylinderNarration'

describe('cylinder presentation registries', () => {
  const model = GeometryEngine.build({ shape: 'cylinder', vertices: [], params: { r: 3, h: 5 }, conditions: [] })

  it('covers all special points, reference segments and faces', () => {
    expect(missingCylinderNarrations(model)).toEqual([])
    expect(getLessonGeometryNarration('cylinder', 'OO1', 'edge')?.audioSrc)
      .toBe('/audio/cylinder/v2/edge-oo1.mp3')
    expect(displayLessonGeometryLabel('cylinder', 'O1A')).toBe('O′A')
    expect(displayLessonGeometryLabel('cylinder', 'lateral')).toBe('Mặt xung quanh')
  })

  it('registers the interactive profile and formula narration', () => {
    expect(isInteractiveLessonKey('cylinder')).toBe(true)
    expect(getInteractiveLessonProfile('cylinder')?.volumeVisualization).toBe('continuous-fill')
    expect(getLessonFormulaNarration('cylinder', 'volume')?.audioSrc)
      .toBe('/audio/cylinder/v2/formulas/volume.mp3')
  })
})
