import { existsSync } from 'node:fs'
import path from 'node:path'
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

  it('has playable clips for all four space diagonals', () => {
    for (const id of ['AC1', 'BD1', 'CA1', 'DB1']) {
      const audioSrc = getRectangularPrismNarration(id, 'edge')?.audioSrc
      expect(audioSrc).toBe(`/audio/rectangular_prism/v2/edge-${id.toLowerCase()}.mp3`)
      expect(existsSync(path.join(process.cwd(), 'public', audioSrc!))).toBe(true)
    }
  })

  it('keeps formula narration explicit about the c dimension', () => {
    expect(getRectangularPrismFormulaNarration('lateral-area').speechText).toContain('nhân với c')
    expect(getRectangularPrismFormulaNarration('volume').speechText).toContain('nhân c')
    expect(getRectangularPrismFormulaNarration('volume').speechText).toContain('vê bằng')
    expect(getRectangularPrismFormulaNarration('volume').speechText).not.toContain('V bằng')
  })
})
