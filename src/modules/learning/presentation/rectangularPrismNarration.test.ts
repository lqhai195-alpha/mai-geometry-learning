import { describe, expect, it } from 'vitest'
import { GeometryEngine } from '@/lib/geo-ai/geometry-engine'
import { getRectangularPrismNarration, missingRectangularPrismNarrations } from './rectangularPrismNarration'
import { getRectangularPrismFormulaNarration } from './rectangularPrismFormulaNarration'

describe('rectangular prism narration', () => {
  it('covers every selectable geometry target', () => {
    const model = GeometryEngine.build({
      shape: 'rectangular_prism',
      vertices: ['A', 'B', 'C', 'D', 'A1', 'B1', 'C1', 'D1'],
      params: { a: 5, b: 3, h: 4 },
    })
    expect(missingRectangularPrismNarrations(model)).toEqual([])
    expect(getRectangularPrismNarration('AA1', 'edge')?.audioSrc).toBe('/audio/rectangular_prism/v2/edge-aa1.mp3')
  })

  it('uses cuboid-specific wording and natural primed labels', () => {
    expect(getRectangularPrismNarration('A1', 'vertex')?.speechText).toContain('A phẩy')
    expect(getRectangularPrismNarration('A1', 'vertex')?.speechText).toContain('hình hộp chữ nhật')
    expect(getRectangularPrismNarration('A1', 'vertex')?.speechText).not.toContain('hình lập phương')
  })

  it('keeps formula narration explicit about the c dimension', () => {
    expect(getRectangularPrismFormulaNarration('lateral-area').speechText).toContain('nhân với c')
    expect(getRectangularPrismFormulaNarration('volume').speechText).toContain('nhân với c')
  })
})
