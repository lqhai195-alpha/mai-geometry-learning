import { describe, expect, it } from 'vitest'
import type { GeometrySpec, GeometryVertex } from '@/types/geo-ai'
import { buildSpecialPoints } from './intersections'

describe('geometry special points', () => {
  it('resolves midpoint edges with digit-suffixed vertex labels', () => {
    const vertices: Record<string, GeometryVertex> = {
      A1: { id: 'A1', label: 'A1', position: { x: 0, y: 2, z: 0 } },
      B1: { id: 'B1', label: 'B1', position: { x: 4, y: 2, z: 0 } },
    }
    const spec: GeometrySpec = {
      shape: 'segment',
      vertices: ['A1', 'B1'],
      params: {},
      conditions: ['M là trung điểm A1B1'],
    }

    expect(buildSpecialPoints(spec, vertices)).toEqual([{
      id: 'M',
      position: { x: 2, y: 2, z: 0 },
      label: 'M',
      description: 'Trung điểm A1B1',
      onEdge: 'A1B1',
    }])
  })
})
