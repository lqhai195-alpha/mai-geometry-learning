import { describe, expect, it } from 'vitest'
import { GeometryEngine } from '@/lib/geo-ai/geometry-engine'
import { getLessonFormulaNarration } from './formulaNarrationRegistry'
import { displayLessonGeometryLabel, getLessonGeometryNarration } from './geometryNarrationRegistry'
import { getInteractiveLessonProfile, isInteractiveLessonKey } from './interactiveLessonProfile'
import { missingSphereNarrations } from './sphereNarration'

describe('sphere presentation registries', () => {
  const model = GeometryEngine.build({ shape: 'sphere', vertices: ['O'], params: { r: 3 }, conditions: [] })

  it('covers the center, reference points, radius, diameter and surface', () => {
    expect(missingSphereNarrations(model)).toEqual([])
    expect(getLessonGeometryNarration('sphere', 'OM', 'edge')?.audioSrc)
      .toBe('/audio/sphere/v2/edge-om.mp3')
    expect(displayLessonGeometryLabel('sphere', 'sphere')).toBe('Mặt cầu')
  })

  it('registers the interactive profile and both formula narrations', () => {
    expect(isInteractiveLessonKey('sphere')).toBe(true)
    expect(getInteractiveLessonProfile('sphere')?.volumeVisualization).toBe('two-thirds-comparison')
    expect(getInteractiveLessonProfile('sphere')?.areaFormulaId).toBe('surface-area')
    expect(getLessonFormulaNarration('sphere', 'surface-area')?.audioSrc)
      .toBe('/audio/sphere/v3/formulas/surface-area.mp3')
    expect(getLessonFormulaNarration('sphere', 'volume')?.audioSrc)
      .toBe('/audio/sphere/v3/formulas/volume.mp3')
  })
})
