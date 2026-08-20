import type { GeometrySpec, GeometryModel, GeometryVertex, GeometryEdge, GeometryFace } from '@/types/geo-ai'
import { vec3 } from '../types'
import { buildSpecialPoints } from '../compute/intersections'

export function buildCone(spec: GeometrySpec): GeometryModel {
  const r = spec.params.r ?? 0.5
  const h = spec.params.h ?? 1

  const apexLabel = spec.apex ?? (spec.vertices.find(v => v === 'S') ?? 'S')
  const baseLabel  = spec.vertices.find(v => v !== apexLabel) ?? 'O'
  const vS = apexLabel
  const vO = baseLabel
  const vA = 'A'
  const vB = 'B'
  const posO = vec3(0, 0, 0)
  const posS = vec3(0, h, 0)
  const posA = vec3(-r, 0, 0)
  const posB = vec3(r, 0, 0)

  const vertices: Record<string, GeometryVertex> = {
    [vS]: { id: vS, position: posS, label: vS },
    [vO]: { id: vO, position: posO, label: '' },
    [vA]: { id: vA, position: posA, label: '' },
    [vB]: { id: vB, position: posB, label: '' },
  }

  const slantHeight = Math.sqrt(r * r + h * h)

  // These are educational reference segments, not polyhedron edges.
  const edges: GeometryEdge[] = [
    { id: `${vS}${vO}`, from: vS, to: vO, type: 'axis', length: h, paramKey: 'h' },
    { id: `${vO}${vA}`, from: vO, to: vA, type: 'radius', length: r, paramKey: 'r' },
    { id: `${vS}${vA}`, from: vS, to: vA, type: 'special', length: slantHeight, paramKey: 'l' },
    { id: `${vS}${vB}`, from: vS, to: vB, type: 'special', length: slantHeight, paramKey: 'l' },
  ]

  const faces: GeometryFace[] = [
    { id: 'base', vertices: [vO, vA, vB], type: 'base', area: Math.PI * r * r },
    { id: 'lateral', vertices: [vS, vA, vB], type: 'lateral', area: Math.PI * r * slantHeight },
  ]

  const specialPoints = [
    ...buildSpecialPoints(spec, vertices).filter((point) => ![vO, vA, vB].includes(point.id)),
    { id: vO, position: posO, label: vO, description: 'Tâm O của mặt đáy hình tròn.' },
    { id: vA, position: posA, label: vA, description: 'Điểm A trên đường tròn đáy; OA là bán kính và SA là đường sinh.' },
    { id: vB, position: posB, label: vB, description: 'Điểm B trên đường tròn đáy; SB là một đường sinh.' },
  ]

  const measurements = {
    volume: (Math.PI * r * r * h) / 3,
    lateralArea: Math.PI * r * slantHeight,
    baseArea: Math.PI * r * r,
    surfaceArea: Math.PI * r * r + Math.PI * r * slantHeight,
    height: h,
    slantHeight,
    radius: r,
  }

  const constructionSteps = [
    {
      index: 0,
      description: `Dựng đường tròn đáy bán kính r`,
      narration: `Dựng đường tròn đáy tâm ${vO} bán kính r.`,
      highlightVertices: [vO],
      highlightFaces: ['base'],
      visibleVertices: [vO, vA, vB],
      visibleEdges: [],
      visibleFaces: ['base'],
    },
    {
      index: 1,
      description: `Dựng đỉnh ${vS}`,
      narration: `Dựng đỉnh ${vS} phía trên tâm đáy, cách đáy h.`,
      highlightVertices: [vS],
      visibleVertices: [vO, vA, vB, vS],
      visibleEdges: [`${vS}${vO}`],
      visibleFaces: ['base'],
    },
    {
      index: 2,
      description: `Tạo mặt xung quanh`,
      narration: `Nối đỉnh ${vS} với mọi điểm trên đường tròn đáy tạo thành mặt nón.`,
      highlightFaces: ['lateral'],
      highlightEdges: [`${vS}${vA}`, `${vS}${vB}`],
      visibleVertices: [vO, vA, vB, vS],
      visibleEdges: [`${vS}${vO}`, `${vO}${vA}`, `${vS}${vA}`, `${vS}${vB}`],
      visibleFaces: ['base', 'lateral'],
    },
  ]

  return { spec, vertices, edges, faces, specialPoints, measurements, constructionSteps }
}
