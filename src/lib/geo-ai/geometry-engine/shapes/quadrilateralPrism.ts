import type {
  ConstructionStep,
  GeometryEdge,
  GeometryFace,
  GeometryModel,
  GeometrySpec,
  GeometryVertex,
  ShapeMeasurements,
  Vector3D,
} from '@/types/geo-ai'
import { buildSpecialPoints } from '../compute/intersections'
import { edgeLength, vec3 } from '../types'

export function quadrilateralPrismBasePoints(params: GeometrySpec['params'], baseShape?: GeometrySpec['baseShape']): Vector3D[] {
  if (baseShape === 'rhombus') {
    const side = Math.max(params.a ?? 3, 0.1)
    const shift = side * 0.5
    const depth = side * Math.sqrt(3) / 2
    return [vec3(0, 0, 0), vec3(side, 0, 0), vec3(side + shift, 0, depth), vec3(shift, 0, depth)]
  }
  const bottomBase = Math.max(params.a ?? 4, 0.1)
  const topBase = Math.min(Math.max(params.c ?? bottomBase * 0.62, 0.1), bottomBase * 0.95)
  const baseAltitude = Math.max(params.d ?? params.b ?? bottomBase * 0.7, 0.1)
  const maxOffset = bottomBase - topBase
  const defaultOffset = maxOffset * 0.28
  const offset = Math.min(Math.max(params.d1 ?? defaultOffset, 0.05), Math.max(maxOffset - 0.05, 0.05))
  return [
    vec3(0, 0, 0),
    vec3(bottomBase, 0, 0),
    vec3(offset + topBase, 0, baseAltitude),
    vec3(offset, 0, baseAltitude),
  ]
}

export function polygonAreaXZ(points: Vector3D[]): number {
  return Math.abs(points.reduce((sum, point, index) => {
    const next = points[(index + 1) % points.length]!
    return sum + point.x * next.z - next.x * point.z
  }, 0)) / 2
}

export function polygonPerimeter(points: Vector3D[]): number {
  return points.reduce((sum, point, index) => sum + edgeLength(point, points[(index + 1) % points.length]!), 0)
}

export function buildQuadrilateralPrism(spec: GeometrySpec): GeometryModel {
  const h = Math.max(spec.params.h ?? 3, 0.1)
  const labels = spec.vertices.length >= 8
    ? spec.vertices
    : ['A', 'B', 'C', 'D', 'A1', 'B1', 'C1', 'D1']
  const [vA, vB, vC, vD, vA1, vB1, vC1, vD1] = labels as [
    string, string, string, string, string, string, string, string,
  ]
  const bottomIds = [vA, vB, vC, vD]
  const topIds = [vA1, vB1, vC1, vD1]
  const basePoints = quadrilateralPrismBasePoints(spec.params, spec.baseShape)
  const topPoints = basePoints.map((point) => vec3(point.x, h, point.z))
  const vertices: Record<string, GeometryVertex> = {}
  bottomIds.forEach((id, index) => { vertices[id] = { id, position: basePoints[index]!, label: id } })
  topIds.forEach((id, index) => { vertices[id] = { id, position: topPoints[index]!, label: id } })

  const baseLengths = basePoints.map((point, index) => edgeLength(point, basePoints[(index + 1) % 4]!))
  const baseEdges: GeometryEdge[] = bottomIds.map((id, index) => ({
    id: `${id}${bottomIds[(index + 1) % 4]}`,
    from: id,
    to: bottomIds[(index + 1) % 4]!,
    type: 'base',
    length: baseLengths[index],
    ...(index === 0 ? { paramKey: 'a' } : index === 2 ? { paramKey: 'c' } : {}),
  }))
  const topEdges: GeometryEdge[] = topIds.map((id, index) => ({
    id: `${id}${topIds[(index + 1) % 4]}`,
    from: id,
    to: topIds[(index + 1) % 4]!,
    type: 'base',
    length: baseLengths[index],
  }))
  const lateralEdges: GeometryEdge[] = bottomIds.map((id, index) => ({
    id: `${id}${topIds[index]}`,
    from: id,
    to: topIds[index]!,
    type: 'lateral',
    length: h,
    ...(index === 0 ? { paramKey: 'h' } : {}),
  }))
  const altitudeEdges: GeometryEdge[] = []
  if (spec.baseShape === 'trapezoid') {
    const foot = 'H'
    const footPosition = vec3(basePoints[3]!.x, 0, basePoints[0]!.z)
    vertices[foot] = { id: foot, position: footPosition, label: '' }
    altitudeEdges.push({
      id: `${vD}${foot}`,
      from: vD,
      to: foot,
      type: 'special',
      length: edgeLength(basePoints[3]!, footPosition),
      paramKey: 'd',
    })
  }
  const edges = [...baseEdges, ...topEdges, ...lateralEdges, ...altitudeEdges]
  const baseArea = polygonAreaXZ(basePoints)
  const perimeter = polygonPerimeter(basePoints)
  const lateralFaceIds = bottomIds.map((id, index) => `${id}${bottomIds[(index + 1) % 4]}${topIds[(index + 1) % 4]}${topIds[index]}`)
  const faces: GeometryFace[] = [
    { id: bottomIds.join(''), vertices: bottomIds, type: 'base', area: baseArea, normal: vec3(0, -1, 0) },
    { id: topIds.join(''), vertices: topIds, type: 'top', area: baseArea, normal: vec3(0, 1, 0) },
    ...bottomIds.map((id, index) => ({
      id: lateralFaceIds[index]!,
      vertices: [id, bottomIds[(index + 1) % 4]!, topIds[(index + 1) % 4]!, topIds[index]!],
      type: 'lateral' as const,
      area: baseLengths[index]! * h,
    })),
  ]
  const measurements: ShapeMeasurements = {
    volume: baseArea * h,
    baseArea,
    perimeter,
    lateralArea: perimeter * h,
    surfaceArea: 2 * baseArea + perimeter * h,
    height: h,
  }
  const baseEdgeIds = baseEdges.map((edge) => edge.id)
  const topEdgeIds = topEdges.map((edge) => edge.id)
  const lateralEdgeIds = lateralEdges.map((edge) => edge.id)
  const constructionSteps: ConstructionStep[] = [
    {
      index: 0,
      description: `Dựng đáy tứ giác ${bottomIds.join('')}`,
      narration: `Dựng tứ giác lồi ${bottomIds.join('')} làm đáy của lăng trụ.`,
      highlightVertices: bottomIds,
      highlightFaces: [bottomIds.join('')],
      visibleVertices: bottomIds,
      visibleEdges: baseEdgeIds,
      visibleFaces: [bottomIds.join('')],
    },
    {
      index: 1,
      description: 'Dựng các cạnh bên vuông góc với đáy',
      narration: 'Từ bốn đỉnh đáy, dựng bốn cạnh bên song song, bằng nhau và có độ dài h.',
      highlightEdges: lateralEdgeIds,
      visibleVertices: [...bottomIds, ...topIds],
      visibleEdges: [...baseEdgeIds, ...lateralEdgeIds],
      visibleFaces: [bottomIds.join('')],
    },
    {
      index: 2,
      description: `Nối mặt đáy thứ hai ${topIds.join('')}`,
      narration: `Nối ${topIds.join('')} để được mặt đáy song song và bằng ${bottomIds.join('')}.`,
      highlightVertices: topIds,
      highlightFaces: [topIds.join('')],
      visibleVertices: [...bottomIds, ...topIds],
      visibleEdges: [...baseEdgeIds, ...topEdgeIds, ...lateralEdgeIds],
      visibleFaces: [bottomIds.join(''), topIds.join(''), ...lateralFaceIds],
    },
  ]
  return {
    spec,
    vertices,
    edges,
    faces,
    specialPoints: buildSpecialPoints(spec, vertices),
    measurements,
    constructionSteps,
  }
}
