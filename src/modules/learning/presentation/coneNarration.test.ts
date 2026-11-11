import { describe, expect, it } from 'vitest'
import { GeometryEngine } from '@/lib/geo-ai/geometry-engine'
import { getLessonFormulaNarration } from './formulaNarrationRegistry'
import { displayLessonGeometryLabel, getLessonGeometryNarration } from './geometryNarrationRegistry'
import { getInteractiveLessonProfile, isInteractiveLessonKey } from './interactiveLessonProfile'
import { missingConeNarrations } from './coneNarration'

describe('cone presentation registries', () => {
  const model = GeometryEngine.build({ shape: 'cone', vertices: ['O', 'S'], params: { r: 3, h: 4 }, conditions: [] })

  it('covers the apex, reference points, special segments and faces', () => {
    expect(missingConeNarrations(model)).toEqual([])
    expect(getLessonGeometryNarration('cone', 'SO', 'edge')?.audioSrc)
      .toBe('/audio/cone/v2/edge-so.mp3')
    expect(displayLessonGeometryLabel('cone', 'base')).toBe('Mặt đáy')
    expect(displayLessonGeometryLabel('cone', 'lateral')).toBe('Mặt xung quanh')
  })

  it('registers the interactive profile and formula narration', () => {
    expect(isInteractiveLessonKey('cone')).toBe(true)
    expect(getInteractiveLessonProfile('cone')?.volumeVisualization).toBe('one-third-comparison')
    expect(getLessonFormulaNarration('cone', 'volume')?.audioSrc)
      .toBe('/audio/cone/v4/formulas/volume.mp3')
  })
})
