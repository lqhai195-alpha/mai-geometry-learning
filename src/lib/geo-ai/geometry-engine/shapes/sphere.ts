import type { GeometrySpec, GeometryModel, GeometryVertex, GeometryEdge, GeometryFace } from '@/types/geo-ai'
import { vec3 } from '../types'
import { buildSpecialPoints } from '../compute/intersections'

export function buildSphere(spec: GeometrySpec): GeometryModel {
  const r = spec.params.r ?? 1
  const vO = spec.vertices[0] ?? 'O'
  const vA = 'A'
  const vB = 'B'
  const vM = 'M'

  const posO = vec3(0, 0, 0)
  const posA = vec3(0, r, 0)
  const posB = vec3(0, -r, 0)
  const posM = vec3(r, 0, 0)

  // These anchors explain the sphere but are not vertices of the solid.
  const vertices: Record<string, GeometryVertex> = {
    [vO]: { id: vO, position: posO, label: '' },
    [vA]: { id: vA, position: posA, label: '' },
    [vB]: { id: vB, position: posB, label: '' },
    [vM]: { id: vM, position: posM, label: '' },
  }

  const edges: GeometryEdge[] = [
    { id: `${vO}${vM}`, from: vO, to: vM, type: 'radius', length: r, paramKey: 'r' },
    { id: `${vA}${vB}`, from: vA, to: vB, type: 'special', length: 2 * r },
  ]

  const faces: GeometryFace[] = [
    { id: 'sphere', vertices: [vO, vA, vB, vM], type: 'lateral', area: 4 * Math.PI * r * r },
  ]

  const specialPoints = [
    ...buildSpecialPoints(spec, vertices).filter((point) => ![vO, vA, vB, vM].includes(point.id)),
    { id: vO, position: posO, label: vO, description: 'Tâm O của mặt cầu và hình cầu.' },
    { id: vA, position: posA, label: vA, description: 'Điểm A trên mặt cầu; A và B là hai đầu mút của đường kính.' },
    { id: vB, position: posB, label: vB, description: 'Điểm B trên mặt cầu; AB là đường kính đi qua tâm O.' },
    { id: vM, position: posM, label: vM, description: 'Điểm M trên mặt cầu; OM là một bán kính.' },
  ]

  const measurements = {
    volume: (4 / 3) * Math.PI * r ** 3,
    surfaceArea: 4 * Math.PI * r * r,
    radius: r,
    diameter: 2 * r,
  }

  const constructionSteps = [
    {
      index: 0,
      description: `Xác định tâm ${vO} và đường kính ${vA}${vB}`,
      narration: `Xác định tâm ${vO}; đoạn ${vA}${vB} đi qua tâm và có độ dài hai R.`,
      highlightVertices: [vO, vA, vB],
      highlightEdges: [`${vA}${vB}`],
      visibleVertices: [vO, vA, vB],
      visibleEdges: [`${vA}${vB}`],
      visibleFaces: [],
    },
    {
      index: 1,
      description: `Dựng mặt cầu bán kính R`,
      narration: `Mọi điểm trên mặt cầu cách tâm ${vO} một khoảng bằng R.`,
      highlightVertices: [vM],
      highlightEdges: [`${vO}${vM}`],
      highlightFaces: ['sphere'],
      visibleVertices: [vO, vA, vB, vM],
      visibleEdges: [`${vO}${vM}`, `${vA}${vB}`],
      visibleFaces: ['sphere'],
    },
  ]

  return { spec, vertices, edges, faces, specialPoints, measurements, constructionSteps }
}
