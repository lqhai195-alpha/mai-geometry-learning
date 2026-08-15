import { describe, expect, it } from 'vitest'
import { getTriangularPrismNarration, missingTriangularPrismNarrations } from './triangularPrismNarration'
import { GeometryEngine } from '@/lib/geo-ai/geometry-engine'

describe('triangular prism narration', () => {
  it('covers every selectable geometry target', () => {
    const model = GeometryEngine.build({
      shape: 'triangular_prism',
      vertices: ['A', 'B', 'C', 'A1', 'B1', 'C1'],
      params: { a: 3, h: 4 },
    })
    expect(missingTriangularPrismNarrations(model)).toEqual([])
    expect(getTriangularPrismNarration('AA1', 'edge')?.audioSrc).toBe('/audio/triangular_prism/v2/edge-aa1.mp3')
  })

  it('spells primed labels naturally for Vbee', () => {
    expect(getTriangularPrismNarration('A1', 'vertex')?.speechText).toContain('A phẩy')
    expect(getTriangularPrismNarration('A1B1', 'edge')?.speechText).toContain('A phẩy B phẩy')
    expect(getTriangularPrismNarration('A1B1', 'edge')?.speechText).not.toContain('′')
  })
})
