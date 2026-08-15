import { describe, expect, it, vi } from 'vitest'
import { GeometryEngine } from '@/lib/geo-ai/geometry-engine'
import { createGeometryViewerAdapter, describeGeometry } from './viewerContract'

const cube = GeometryEngine.build({ shape: 'cube', vertices: [], params: { a: 3 }, conditions: [] })
const triangularPyramid = GeometryEngine.build({
  shape: 'triangular_pyramid',
  vertices: [],
  params: { a: 5, h: 4 },
  conditions: [],
})
const squarePyramid = GeometryEngine.build({
  shape: 'square_pyramid',
  vertices: [],
  params: { a: 5, h: 4 },
  conditions: [],
})
const cylinder = GeometryEngine.build({
  shape: 'cylinder',
  vertices: [],
  params: { r: 3, h: 5 },
  conditions: [],
})
const sphere = GeometryEngine.build({
  shape: 'sphere',
  vertices: ['O'],
  params: { r: 3 },
  conditions: [],
})

describe('geometry viewer contract', () => {
  it('describes the semantic cube independently from WebGL', () => {
    const state = describeGeometry(cube, null)
    expect(state.vertices).toHaveLength(8)
    expect(state.edges).toHaveLength(12)
    expect(state.faces).toHaveLength(6)
  })

  it('notifies subscribers when a target is highlighted', () => {
    const adapter = createGeometryViewerAdapter(cube)
    const listener = vi.fn()
    const unsubscribe = adapter.subscribe(listener)
    adapter.highlight({ id: 'A', type: 'vertex' })
    expect(listener).toHaveBeenCalledWith({ id: 'A', type: 'vertex' })
    expect(adapter.describeState().selected?.id).toBe('A')
    unsubscribe()
  })

  it('keeps educational anchors separate from pyramid topology', () => {
    const state = describeGeometry(triangularPyramid, null)

    expect(state.vertices).toEqual(['A', 'B', 'C', 'S'])
    expect(state.edges).toEqual(['AB', 'BC', 'AC', 'SA', 'SB', 'SC'])
    expect(state.faces).toEqual(['ABC', 'SAB', 'SBC', 'SAC'])
    expect(state.specialPoints).toEqual(['O', 'H'])
    expect(state.auxiliaryEdges).toEqual(['SO', 'SH'])
  })

  it('keeps square-pyramid anchors separate from structural topology', () => {
    const state = describeGeometry(squarePyramid, null)

    expect(state.vertices).toEqual(['A', 'B', 'C', 'D', 'S'])
    expect(state.edges).toEqual(['AB', 'BC', 'CD', 'DA', 'SA', 'SB', 'SC', 'SD'])
    expect(state.faces).toEqual(['ABCD', 'SAB', 'SBC', 'SCD', 'SDA'])
    expect(state.specialPoints).toEqual(['O', 'H'])
    expect(state.auxiliaryEdges).toEqual(['SO', 'SH'])
  })

  it('describes cylinder references without pretending they are polyhedron vertices or edges', () => {
    const state = describeGeometry(cylinder, null)

    expect(state.vertices).toEqual([])
    expect(state.edges).toEqual([])
    expect(state.faces).toEqual(['bottom', 'top', 'lateral'])
    expect(state.specialPoints).toEqual(['O', 'O1', 'A', 'B', 'C', 'D'])
    expect(state.auxiliaryEdges).toEqual(['OO1', 'O1A', 'OC', 'AB', 'CD'])
  })

  it('describes sphere anchors without pretending they are vertices or edges', () => {
    const state = describeGeometry(sphere, null)

    expect(state.vertices).toEqual([])
    expect(state.edges).toEqual([])
    expect(state.faces).toEqual(['sphere'])
    expect(state.specialPoints).toEqual(['O', 'A', 'B', 'M'])
    expect(state.auxiliaryEdges).toEqual(['OM', 'AB'])
  })
})
