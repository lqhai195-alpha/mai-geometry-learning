import { describe, expect, it } from 'vitest'
import { GeometryEngine } from '@/lib/geo-ai/geometry-engine'
import { getQuadrilateralPrismNarration, missingQuadrilateralPrismNarrations } from './quadrilateralPrismNarration'
import { getLessonFormulaNarration } from './formulaNarrationRegistry'
import { displayLessonGeometryLabel, getLessonGeometryNarration } from './geometryNarrationRegistry'
import { getPrismLessonProfile, isPrismLessonKey } from './prismLessonProfile'

describe('quadrilateral prism presentation registry', () => {
  it('covers every selectable geometry target', () => {
    const model = GeometryEngine.build({
      shape: 'quadrilateral_prism',
      vertices: ['A', 'B', 'C', 'D', 'A1', 'B1', 'C1', 'D1'],
      params: { a: 6, c: 3.5, d: 4, h: 5 },
    })
    expect(missingQuadrilateralPrismNarrations(model)).toEqual([])
    expect(getQuadrilateralPrismNarration('DD1', 'edge')?.speechText).toContain('D D phẩy')
  })

  it('resolves geometry, formulas and lesson copy through shared registries', () => {
    expect(isPrismLessonKey('quadrilateral_prism')).toBe(true)
    expect(getPrismLessonProfile('quadrilateral_prism')?.supportsAreaUnfolding).toBe(false)
    expect(displayLessonGeometryLabel('quadrilateral_prism', 'A1B1')).toBe('A′B′')
    expect(getLessonGeometryNarration('quadrilateral_prism', 'ABCD', 'face')?.audioSrc)
      .toBe('/audio/quadrilateral_prism/v2/face-abcd.mp3')
    expect(getLessonFormulaNarration('quadrilateral_prism', 'total-area')?.audioSrc)
      .toBe('/audio/quadrilateral_prism/v2/formulas/total-area.mp3')
  })
})
