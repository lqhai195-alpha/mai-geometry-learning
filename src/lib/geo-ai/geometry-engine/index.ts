import type { GeometryModel, GeometrySpec, GeometryVertex, ShapeMeasurements } from '@/types/geo-ai'
import { buildCone } from './shapes/cone'
import { buildCube } from './shapes/cube'
import { buildCylinder } from './shapes/cylinder'
import { buildPyramid } from './shapes/pyramid'
import { buildQuadrilateralPrism } from './shapes/quadrilateralPrism'
import { buildRectangularPrism } from './shapes/rectangularPrism'
import { buildPrism } from './shapes/prism'
import { buildSphere } from './shapes/sphere'
import { buildTetrahedron } from './shapes/tetrahedron'
import { buildTriangularPyramid } from './shapes/triangularPyramid'
import { vec3 } from './types'

// 2D flat shape builders
import { buildAngle } from './shapes/flat/angle'
import { buildCircle } from './shapes/flat/circle'
import { buildLine } from './shapes/flat/line'
import { buildParallelogram } from './shapes/flat/parallelogram'
import { buildPoint } from './shapes/flat/point'
import { buildRectangle } from './shapes/flat/rectangle'
import { buildSegment } from './shapes/flat/segment'
import { buildFlatTriangle } from './shapes/flat/triangle'
import { buildTrapezoid } from './shapes/flat/trapezoid'

export class GeometryEngine {
  static build(spec: GeometrySpec): GeometryModel {
    return autoFillParamKeys(GeometryEngine.dispatch(spec))
  }

  private static dispatch(spec: GeometrySpec): GeometryModel {
    switch (spec.shape) {
      case 'square_pyramid':
      case 'general_pyramid':
        return buildPyramid(spec)

      case 'triangular_pyramid':
        return buildTriangularPyramid(spec)

      case 'cube':
        return buildCube(spec)

      case 'rectangular_prism':
        return buildRectangularPrism(spec)

      case 'triangular_prism':
        return buildPrism(spec)

      case 'quadrilateral_prism':
        return buildQuadrilateralPrism(spec)

      case 'tetrahedron':
        return buildTetrahedron(spec)

      case 'cylinder':
        return buildCylinder(spec)

      case 'cone':
        return buildCone(spec)

      case 'sphere':
        return buildSphere(spec)

      case 'hyperboloid':
      case 'paraboloid':
        return buildCurvedSurface(spec)

      case 'point':
        return buildPoint(spec)

      case 'segment':
      case 'perpendicular_bisector':
        return buildSegment(spec)

      case 'line':
      case 'ray':
      case 'parallel_lines':
      case 'perpendicular_lines':
        return buildLine(spec)

      case 'angle':
      case 'angle_bisector':
        return buildAngle(spec)

      case 'triangle':
      case 'equilateral_triangle':
      case 'isosceles_triangle':
      case 'right_triangle':
      case 'right_isosceles_triangle':
        return buildFlatTriangle(spec)

      case 'rectangle':
      case 'square':
        return buildRectangle(spec)

      case 'parallelogram':
      case 'rhombus':
        return buildParallelogram(spec)

      case 'trapezoid':
      case 'isosceles_trapezoid':
        return buildTrapezoid(spec)

      case 'circle':
      case 'sector':
        return buildCircle(spec)
    }
  }
}

/**
 * Fill in `paramKey` for planar dimensions when a shape builder did not assign
 * them explicitly. Builders use real coordinates, so a tight tolerance is safe.
 */
function autoFillParamKeys(model: GeometryModel): GeometryModel {
  const params = model.spec.params
  const targets: Array<['a' | 'b', number]> = []
  if (typeof params.a === 'number' && params.a > 0) targets.push(['a', params.a])
  // In a quadrilateral prism, b/d is the altitude of the base polygon, not an edge.
  if (model.spec.shape !== 'quadrilateral_prism' && typeof params.b === 'number' && params.b > 0) {
    targets.push(['b', params.b])
  }
  if (targets.length === 0) return model

  const alreadyKeyed = new Set(model.edges.filter((edge) => edge.paramKey).map((edge) => edge.paramKey))
  const usedEdgeIds = new Set(model.edges.filter((edge) => edge.paramKey).map((edge) => edge.id))
  const assign: Record<string, 'a' | 'b'> = {}

  for (const [key, value] of targets) {
    if (alreadyKeyed.has(key)) continue
    let bestId: string | null = null
    let bestDiff = Infinity
    for (const edge of model.edges) {
      if (edge.type === 'radius' || usedEdgeIds.has(edge.id) || assign[edge.id]) continue
      const diff = Math.abs((edge.length ?? 0) - value)
      if (diff < bestDiff) {
        bestDiff = diff
        bestId = edge.id
      }
    }
    if (bestId && bestDiff <= value * 0.02) assign[bestId] = key
  }

  if (Object.keys(assign).length === 0) return model
  return {
    ...model,
    edges: model.edges.map((edge) => (assign[edge.id] ? { ...edge, paramKey: assign[edge.id] } : edge)),
  }
}

function buildCurvedSurface(spec: GeometrySpec): GeometryModel {
  const radius = spec.params.r ?? 1
  const height = spec.params.h ?? 1
  const centerLabel = spec.vertices[0] ?? 'O'
  const vertices: Record<string, GeometryVertex> = {
    [centerLabel]: { id: centerLabel, position: vec3(0, 0, 0), label: centerLabel },
  }
  const measurements: ShapeMeasurements = { radius, height }

  return {
    spec,
    vertices,
    edges: [],
    faces: [],
    specialPoints: [],
    measurements,
    constructionSteps: [],
  }
}

export { computeMeasurements, formulaText } from './compute/measurements'
export { buildSpecialPoints, computeMidpoint } from './compute/intersections'
export { edgeLength, midpoint, triangleArea, vec3 } from './types'
