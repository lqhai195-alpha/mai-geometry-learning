import type { GeometrySpec, GeometryModel, GeometryVertex, GeometryEdge, GeometryFace } from '@/types/geo-ai'
import { vec3 } from '../types'
import { buildSpecialPoints } from '../compute/intersections'

export function buildCylinder(spec: GeometrySpec): GeometryModel {
  const r = spec.params.r ?? 0.5
  const h = spec.params.h ?? 1

  const labels = spec.vertices.length >= 2 ? spec.vertices : ['O', 'O1']
  const vO  = labels[0] ?? 'O'
  const vO1 = labels[1] ?? 'O1'

  const posO  = vec3(0, 0, 0)
  const posO1 = vec3(0, h, 0)
  const vA = 'A'
  const vB = 'B'
  const vC = 'C'
  const vD = 'D'
  const posA = vec3(-r, h, 0)
  const posB = vec3(-r, 0, 0)
  const posC = vec3(r, 0, 0)
  const posD = vec3(r, h, 0)

  const vertices: Record<string, GeometryVertex> = {
    [vO]:  { id: vO,  position: posO,  label: '' },
    [vO1]: { id: vO1, position: posO1, label: '' },
    [vA]:  { id: vA,  position: posA,  label: '' },
    [vB]:  { id: vB,  position: posB,  label: '' },
    [vC]:  { id: vC,  position: posC,  label: '' },
    [vD]:  { id: vD,  position: posD,  label: '' },
  }

  // These are educational reference segments, not structural edges of a polyhedron.
  const edges: GeometryEdge[] = [
    { id: `${vO}${vO1}`, from: vO,  to: vO1, type: 'axis',   length: h, paramKey: 'h' },
    { id: `${vO1}${vA}`, from: vO1, to: vA,  type: 'radius', length: r },
    { id: `${vO}${vC}`,  from: vO,  to: vC,  type: 'radius', length: r, paramKey: 'r' },
    { id: `${vA}${vB}`,  from: vA,  to: vB,  type: 'special', length: h },
    { id: `${vC}${vD}`,  from: vC,  to: vD,  type: 'special', length: h },
  ]

  const faces: GeometryFace[] = [
    { id: 'bottom', vertices: [vO],  type: 'base', area: Math.PI * r * r },
    { id: 'top',    vertices: [vO1], type: 'top',  area: Math.PI * r * r },
    { id: 'lateral', vertices: [vO, vO1], type: 'lateral', area: 2 * Math.PI * r * h },
  ]

  const specialPoints = [
    ...buildSpecialPoints(spec, vertices).filter((point) => ![vO, vO1, vA, vB, vC, vD].includes(point.id)),
    { id: vO, position: posO, label: vO, description: 'Tâm O của mặt đáy dưới.' },
    { id: vO1, position: posO1, label: vO1, description: 'Tâm O′ của mặt đáy trên.' },
    { id: vA, position: posA, label: vA, description: 'Điểm A trên đường tròn đáy trên; A và B xác định đường sinh AB.' },
    { id: vB, position: posB, label: vB, description: 'Điểm B trên đường tròn đáy dưới; AB là một đường sinh.' },
    { id: vC, position: posC, label: vC, description: 'Điểm C trên đường tròn đáy dưới; OC là một bán kính đáy.' },
    { id: vD, position: posD, label: vD, description: 'Điểm D trên đường tròn đáy trên; CD là một đường sinh.' },
  ]

  const measurements = {
    volume: Math.PI * r * r * h,
    lateralArea: 2 * Math.PI * r * h,
    baseArea: Math.PI * r * r,
    surfaceArea: 2 * Math.PI * r * r + 2 * Math.PI * r * h,
    height: h,
    radius: r,
  }

  const constructionSteps = [
    {
      index: 0,
      description: `Dựng đường tròn đáy bán kính r`,
      narration: `Dựng đường tròn đáy tâm ${vO} bán kính r.`,
      highlightVertices: [vO],
      highlightFaces: ['bottom'],
      visibleVertices: [vO, vB, vC],
      visibleEdges: [],
      visibleFaces: ['bottom'],
    },
    {
      index: 1,
      description: `Dựng đường tròn trên bán kính r`,
      narration: `Dựng đường tròn trên tâm ${vO1} bán kính r song song với đáy, cách đáy h.`,
      highlightVertices: [vO1],
      highlightFaces: ['top'],
      visibleVertices: [vO, vO1, vA, vB, vC, vD],
      visibleEdges: [`${vO1}${vA}`, `${vO}${vC}`],
      visibleFaces: ['bottom', 'top'],
    },
    {
      index: 2,
      description: `Nối hai đường tròn bằng mặt xung quanh`,
      narration: `Nối hai đường tròn bằng mặt xung quanh hình trụ.`,
      highlightEdges: [`${vO}${vO1}`, `${vA}${vB}`, `${vC}${vD}`],
      highlightFaces: ['lateral'],
      visibleVertices: [vO, vO1, vA, vB, vC, vD],
      visibleEdges: [`${vO}${vO1}`, `${vO1}${vA}`, `${vO}${vC}`, `${vA}${vB}`, `${vC}${vD}`],
      visibleFaces: ['bottom', 'top', 'lateral'],
    },
  ]

  return { spec, vertices, edges, faces, specialPoints, measurements, constructionSteps }
}
