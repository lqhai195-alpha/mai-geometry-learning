import { describe, expect, it } from 'vitest'
import { buildCubeNetSvg, CUBE_NETS, isValidCubeNet } from './cubeNetTemplate'

describe('cube printable net', () => {
  it('ships only valid six-face cube nets', () => {
    expect(CUBE_NETS).toHaveLength(3)
    expect(CUBE_NETS.every((net) => isValidCubeNet(net.cells))).toBe(true)
    expect(isValidCubeNet([[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]])).toBe(false)
  })

  it('creates an SVG with cut lines, fold lines, tabs and a clamped edge size', () => {
    const svg = buildCubeNetSvg('cross', 40)
    expect(svg).toContain('<svg')
    expect(svg).toContain('stroke-dasharray="3 2"')
    expect((svg.match(/<path d=/g) ?? []).length).toBe(19)
    expect(svg).toContain('Cạnh 40 mm')
    expect(buildCubeNetSvg('cross', 200)).toContain('Cạnh 80 mm')
  })
})
