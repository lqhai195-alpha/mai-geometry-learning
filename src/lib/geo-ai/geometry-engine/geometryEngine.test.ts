import { describe, expect, it } from 'vitest'
import type { GeometryModel, GeometrySpec, ShapeMeasurements } from '@/types/geo-ai'
import { computeMeasurements, formulaText, GeometryEngine } from '.'

interface ShapeCase {
  name: string
  spec: GeometrySpec
  topology: { vertices: number; edges: number; faces: number }
}

const shapeCases: ShapeCase[] = [
  { name: 'hình lập phương', spec: { shape: 'cube', vertices: [], params: { a: 3 }, conditions: [] }, topology: { vertices: 8, edges: 12, faces: 6 } },
  { name: 'hình hộp chữ nhật', spec: { shape: 'rectangular_prism', vertices: [], params: { a: 4, b: 3, h: 2 }, conditions: [] }, topology: { vertices: 8, edges: 12, faces: 6 } },
  { name: 'lăng trụ tam giác đều', spec: { shape: 'triangular_prism', vertices: [], params: { a: 4, h: 5 }, conditions: [] }, topology: { vertices: 6, edges: 9, faces: 5 } },
  { name: 'lăng trụ tam giác vuông', spec: { shape: 'triangular_prism', vertices: [], params: { a: 3, b: 4, h: 6 }, conditions: [] }, topology: { vertices: 6, edges: 9, faces: 5 } },
  { name: 'lăng trụ tứ giác', spec: { shape: 'quadrilateral_prism', vertices: [], params: { a: 6, b: 4, c: 3.5, d: 4, h: 5 }, conditions: [] }, topology: { vertices: 8, edges: 12, faces: 6 } },
  { name: 'chóp tam giác đều', spec: { shape: 'triangular_pyramid', vertices: [], params: { a: 5, h: 4 }, conditions: [] }, topology: { vertices: 4, edges: 6, faces: 4 } },
  { name: 'chóp tứ giác đều', spec: { shape: 'square_pyramid', vertices: [], params: { a: 5, h: 4 }, conditions: [] }, topology: { vertices: 5, edges: 8, faces: 5 } },
  { name: 'hình trụ', spec: { shape: 'cylinder', vertices: [], params: { r: 3, h: 5 }, conditions: [] }, topology: { vertices: 0, edges: 0, faces: 3 } },
  { name: 'hình nón', spec: { shape: 'cone', vertices: ['O', 'S'], apex: 'S', params: { r: 3, h: 4, l: 5 }, conditions: [] }, topology: { vertices: 1, edges: 0, faces: 2 } },
  { name: 'hình cầu', spec: { shape: 'sphere', vertices: ['O'], params: { r: 3 }, conditions: [] }, topology: { vertices: 0, edges: 0, faces: 1 } },
]

function expectMeasurementClose(actual: ShapeMeasurements, expected: ShapeMeasurements) {
  for (const key of ['volume', 'baseArea', 'perimeter', 'lateralArea', 'surfaceArea', 'height', 'slantHeight', 'radius'] as const) {
    if (expected[key] === undefined) continue
    expect(actual[key], key).toBeCloseTo(expected[key]!, 8)
  }
}

function assertReferencesExist(model: GeometryModel) {
  const vertexIds = new Set(Object.keys(model.vertices))
  const edgeIds = new Set(model.edges.map((edge) => edge.id))
  const faceIds = new Set(model.faces.map((face) => face.id))

  for (const edge of model.edges) {
    expect(vertexIds.has(edge.from), `${edge.id}.from`).toBe(true)
    expect(vertexIds.has(edge.to), `${edge.id}.to`).toBe(true)
  }
  for (const face of model.faces) {
    expect(face.vertices.length, `${face.id}.vertices`).toBeGreaterThan(0)
    for (const vertexId of face.vertices) expect(vertexIds.has(vertexId), `${face.id}.${vertexId}`).toBe(true)
  }
  for (const point of model.specialPoints) {
    if (point.onEdge) expect(edgeIds.has(point.onEdge), `${point.id}.onEdge`).toBe(true)
  }
  for (const step of model.constructionSteps) {
    for (const id of [...(step.highlightVertices ?? []), ...(step.visibleVertices ?? [])]) {
      expect(vertexIds.has(id), `step ${step.index} vertex ${id}`).toBe(true)
    }
    for (const id of [...(step.highlightEdges ?? []), ...(step.visibleEdges ?? [])]) {
      expect(edgeIds.has(id), `step ${step.index} edge ${id}`).toBe(true)
    }
    for (const id of [...(step.highlightFaces ?? []), ...(step.visibleFaces ?? [])]) {
      expect(faceIds.has(id), `step ${step.index} face ${id}`).toBe(true)
    }
  }
}

describe('curriculum 3D geometry contract', () => {
  for (const shapeCase of shapeCases) {
    it(`keeps ${shapeCase.name} mathematically and structurally consistent`, () => {
      const model = GeometryEngine.build(shapeCase.spec)
      const faceVertexIds = new Set(model.faces.flatMap((face) => face.vertices))
      const structuralVertices = Object.values(model.vertices)
        .filter((vertex) => vertex.label && faceVertexIds.has(vertex.id))
      const structuralEdges = model.edges.filter((edge) => edge.type === 'base' || edge.type === 'lateral')

      expect(structuralVertices).toHaveLength(shapeCase.topology.vertices)
      expect(structuralEdges).toHaveLength(shapeCase.topology.edges)
      expect(model.faces).toHaveLength(shapeCase.topology.faces)
      assertReferencesExist(model)
      expectMeasurementClose(
        model.measurements,
        computeMeasurements(shapeCase.spec, model.vertices, model.edges, model.faces),
      )

      for (const value of Object.values(model.measurements)) {
        if (value === undefined) continue
        expect(Number.isFinite(value)).toBe(true)
        expect(value).toBeGreaterThanOrEqual(0)
      }
      for (const edge of model.edges) {
        expect(Number.isFinite(edge.length ?? 0)).toBe(true)
        expect(edge.length ?? 0).toBeGreaterThanOrEqual(0)
        if (!edge.paramKey) continue
        const paramValue = shapeCase.spec.params[edge.paramKey as keyof GeometrySpec['params']]
        if (typeof paramValue === 'number') expect(edge.length).toBeCloseTo(paramValue, 8)
      }
    })
  }

  it('uses the correct base and narration for a right-triangle prism', () => {
    const shapeCase = shapeCases.find((item) => item.name === 'lăng trụ tam giác vuông')!
    const model = GeometryEngine.build(shapeCase.spec)

    expect(model.measurements.baseArea).toBe(6)
    expect(model.measurements.perimeter).toBe(12)
    expect(model.measurements.volume).toBe(36)
    expect(model.measurements.lateralArea).toBe(72)
    expect(model.constructionSteps[0]?.narration).toContain('vuông tại A')
    expect(model.constructionSteps[2]?.narration).not.toContain('tam giác đều')
  })

  it('uses formulas valid for every triangular base', () => {
    expect(formulaText('triangular_prism')).toEqual({
      volume: 'V = Sđáy × h',
      surfaceArea: 'Stp = 2Sđáy + Cđáy × h',
      lateralArea: 'Sxq = Cđáy × h',
    })
  })
})
