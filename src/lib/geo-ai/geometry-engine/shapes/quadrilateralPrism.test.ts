import { describe, expect, it } from 'vitest'
import { GeometryEngine } from '..'
import { polygonAreaXZ, polygonPerimeter, quadrilateralPrismBasePoints } from './quadrilateralPrism'

describe('quadrilateral prism geometry', () => {
  it('builds a right prism with two equal parallel quadrilateral bases', () => {
    const params = { a: 6, b: 4, c: 3.5, d: 4, h: 5 }
    const model = GeometryEngine.build({
      shape: 'quadrilateral_prism',
      vertices: [],
      params,
      conditions: [],
    })

    expect(Object.keys(model.vertices)).toHaveLength(8)
    expect(model.edges).toHaveLength(12)
    expect(model.faces).toHaveLength(6)
    expect(8 - 12 + 6).toBe(2)
    expect(model.faces[0]!.area).toBeCloseTo(model.faces[1]!.area!, 8)
    expect(['A', 'B', 'C', 'D'].every((id) => {
      const top = model.vertices[`${id}1`]!.position
      const bottom = model.vertices[id]!.position
      return top.x === bottom.x && top.z === bottom.z && top.y - bottom.y === params.h
    })).toBe(true)
    expect(model.edges.filter((edge) => edge.type === 'lateral').every((edge) => edge.length === params.h)).toBe(true)
    expect(model.edges.find((edge) => edge.paramKey === 'a')?.id).toBe('AB')
    expect(model.edges.find((edge) => edge.paramKey === 'c')?.id).toBe('CD')
    expect(model.edges.some((edge) => edge.paramKey === 'b')).toBe(false)
  })

  it('computes volume and areas from the polygon base instead of treating it as a cuboid', () => {
    const params = { a: 7, b: 4, c: 4, d: 4, h: 6 }
    const points = quadrilateralPrismBasePoints(params)
    const baseArea = polygonAreaXZ(points)
    const perimeter = polygonPerimeter(points)
    const model = GeometryEngine.build({ shape: 'quadrilateral_prism', vertices: [], params, conditions: [] })

    expect(model.measurements.baseArea).toBeCloseTo(baseArea, 8)
    expect(model.measurements.volume).toBeCloseTo(baseArea * params.h, 8)
    expect(model.measurements.lateralArea).toBeCloseTo(perimeter * params.h, 8)
    expect(model.measurements.surfaceArea).toBeCloseTo(2 * baseArea + perimeter * params.h, 8)
    expect(baseArea).not.toBe(params.a * params.b)
  })

  it('marks the trapezoid altitude separately from its sides', () => {
    const model = GeometryEngine.build({
      shape: 'quadrilateral_prism',
      baseShape: 'trapezoid',
      vertices: [],
      params: { a: 9, c: 4, d: 6, h: 15.4 },
      conditions: [],
    })
    const altitude = model.edges.find((edge) => edge.paramKey === 'd')!
    const start = model.vertices[altitude.from]!.position
    const end = model.vertices[altitude.to]!.position

    expect(altitude.length).toBe(6)
    expect(start.x).toBe(end.x)
    expect(start.y).toBe(end.y)
    expect(model.measurements.baseArea).toBe(39)
  })
})
