import { describe, expect, it } from 'vitest'
import { GeometryEngine } from '@/lib/geo-ai/geometry-engine'
import { prismWaterGeometry, unfoldedPrismVertexPosition, unfoldedVertexPosition } from './GeometryMesh'

const model = GeometryEngine.build({
  shape: 'rectangular_prism',
  vertices: [],
  params: { a: 4, b: 3, h: 2 },
  conditions: [],
})

describe('cuboid unfolding', () => {
  it('places all six faces on one plane without deforming them', () => {
    for (const face of model.faces) {
      const closed = face.vertices.map((id) => model.vertices[id]!.position)
      const open = face.vertices.map((id) =>
        unfoldedVertexPosition(face, model.vertices[id]!, model.vertices, 'full', 1),
      )

      expect(open.every((point) => Math.abs(point.z - 1.5) < 0.0001)).toBe(true)
      for (let index = 0; index < closed.length; index++) {
        const next = (index + 1) % closed.length
        const closedLength = Math.hypot(
          closed[next]!.x - closed[index]!.x,
          closed[next]!.y - closed[index]!.y,
          closed[next]!.z - closed[index]!.z,
        )
        expect(open[index]!.distanceTo(open[next]!)).toBeCloseTo(closedLength, 5)
      }
    }
  })

  it('places the four side faces into a flat strip', () => {
    const lateralFaces = model.faces.filter((face) => face.type === 'lateral')
    const openPoints = lateralFaces.flatMap((face) =>
      face.vertices.map((id) =>
        unfoldedVertexPosition(face, model.vertices[id]!, model.vertices, 'strip', 1),
      ),
    )

    expect(openPoints.every((point) => Math.abs(point.z - 1.5) < 0.0001)).toBe(true)
    const xValues = openPoints.map((point) => point.x)
    expect(Math.max(...xValues) - Math.min(...xValues)).toBeCloseTo(14, 5)
  })

  it('uses the textbook cuboid net order with caps attached to the middle face', () => {
    const front = model.faces.find((face) => face.id === 'ABB1A1')!
    const left = model.faces.find((face) => face.id === 'DAA1D1')!
    const top = model.faces.find((face) => face.id === 'A1B1C1D1')!
    const bottom = model.faces.find((face) => face.id === 'ABCD')!

    const frontA = unfoldedVertexPosition(front, model.vertices.A!, model.vertices, 'full', 1)
    const leftA = unfoldedVertexPosition(left, model.vertices.A!, model.vertices, 'full', 1)
    const frontB = unfoldedVertexPosition(front, model.vertices.B!, model.vertices, 'full', 1)
    const topA1 = unfoldedVertexPosition(top, model.vertices.A1!, model.vertices, 'full', 1)
    const topD1 = unfoldedVertexPosition(top, model.vertices.D1!, model.vertices, 'full', 1)
    const bottomA = unfoldedVertexPosition(bottom, model.vertices.A!, model.vertices, 'full', 1)
    const bottomD = unfoldedVertexPosition(bottom, model.vertices.D!, model.vertices, 'full', 1)

    expect(leftA.distanceTo(frontA)).toBeCloseTo(0, 5)
    expect(frontA.x).toBeCloseTo(-2, 5)
    expect(frontB.x).toBeCloseTo(2, 5)

    expect(topA1.x).toBeCloseTo(frontA.x, 5)
    expect(topA1.y).toBeCloseTo(2, 5)
    expect(topD1.y).toBeCloseTo(5, 5)

    expect(bottomA.x).toBeCloseTo(frontA.x, 5)
    expect(bottomA.y).toBeCloseTo(0, 5)
    expect(bottomD.y).toBeCloseTo(-3, 5)
  })
})

describe.each([
  ['triangular_prism', { a: 4, b: 3, h: 5 }],
  ['quadrilateral_prism', { a: 6, c: 3.5, d: 4, h: 5 }],
] as const)('%s unfolding', (shape, params) => {
  const prism = GeometryEngine.build({ shape, vertices: [], params, conditions: [] })
  const point = (face: (typeof prism.faces)[number], id: string, mode: 'full' | 'strip') =>
    unfoldedPrismVertexPosition(face, prism.vertices[id]!, prism.vertices, prism.faces, mode, 1)

  it('closes the waterline over the entire base and keeps both caps and walls', () => {
    const { geometry, bottom, rim } = prismWaterGeometry(prism)!
    const base = prism.faces.find((face) => face.type === 'base')!
    expect(rim).toHaveLength(base.vertices.length + 1)
    expect(rim.at(-1)).toEqual(rim[0])
    base.vertices.forEach((id, i) => {
      const { x, y, z } = prism.vertices[id]!.position
      expect(rim[i]!.toArray()).toEqual([x, params.h, z])
      expect(bottom).toBe(y)
    })
    geometry.computeBoundingBox()
    expect(geometry.boundingBox!.min.y).toBeCloseTo(0)
    expect(geometry.boundingBox!.max.y).toBeCloseTo(params.h)
    expect(new Set(geometry.groups.map(group => group.materialIndex))).toEqual(new Set([0, 1]))
    geometry.dispose()
  })

  it('opens every face into a length-preserving flat net', () => {
    const planeZ = point(prism.faces[0]!, prism.faces[0]!.vertices[0]!, 'full').z
    for (const face of prism.faces) {
      const closed = face.vertices.map((id) => prism.vertices[id]!.position)
      const opened = face.vertices.map((id) => point(face, id, 'full'))
      expect(opened.every((item) => Math.abs(item.z - planeZ) < 0.0001)).toBe(true)
      for (let index = 0; index < closed.length; index++) {
        const next = (index + 1) % closed.length
        expect(opened[index]!.distanceTo(opened[next]!)).toBeCloseTo(Math.hypot(
          closed[next]!.x - closed[index]!.x,
          closed[next]!.y - closed[index]!.y,
          closed[next]!.z - closed[index]!.z,
        ), 5)
      }
    }
  })

  it('joins the lateral strip and attaches both bases in the full net', () => {
    const base = prism.faces.find((face) => face.type === 'base')!
    const top = prism.faces.find((face) => face.type === 'top')!
    const lateral = prism.faces.filter((face) => face.type === 'lateral')
    const baseIds = base.vertices
    const topIds = top.vertices
    for (let index = 0; index < lateral.length - 1; index++) {
      const sharedBaseId = baseIds[(index + 1) % baseIds.length]!
      expect(point(lateral[index]!, sharedBaseId, 'strip').distanceTo(
        point(lateral[index + 1]!, sharedBaseId, 'strip'),
      )).toBeLessThan(0.0001)
    }
    expect(point(base, baseIds[0]!, 'full').distanceTo(point(lateral[0]!, baseIds[0]!, 'full'))).toBeLessThan(0.0001)
    expect(point(base, baseIds[1]!, 'full').distanceTo(point(lateral[0]!, baseIds[1]!, 'full'))).toBeLessThan(0.0001)
    expect(point(top, topIds[0]!, 'full').distanceTo(point(lateral[0]!, topIds[0]!, 'full'))).toBeLessThan(0.0001)
    expect(point(top, topIds[1]!, 'full').distanceTo(point(lateral[0]!, topIds[1]!, 'full'))).toBeLessThan(0.0001)
  })

  it('keeps neighboring faces connected during the opening animation', () => {
    const lateral = prism.faces.filter((face) => face.type === 'lateral')
    const base = prism.faces.find((face) => face.type === 'base')!
    const sharedId = base.vertices[1]!
    const midway = (face: (typeof prism.faces)[number]) =>
      unfoldedPrismVertexPosition(face, prism.vertices[sharedId]!, prism.vertices, prism.faces, 'full', 0.5)
    expect(midway(lateral[0]!).distanceTo(midway(lateral[1]!))).toBeLessThan(0.0001)
    expect(midway(base).distanceTo(midway(lateral[0]!))).toBeLessThan(0.0001)
  })
})
