'use client'
import { Line, Html, Edges } from '@react-three/drei'
import { useRef, useMemo, useEffect, useCallback, createContext, useContext } from 'react'
import * as THREE from 'three'
import type { GeometryModel, GeometryVertex, GeometryFace, UnfoldMode } from '@/types/geo-ai'
import { ObjectLabel } from './ObjectLabel'

// Shared accent color — set by GeometryMesh's Provider, consumed by sub-components
// without prop drilling. undefined = use each component's own default color.
const AccentColorContext = createContext<string | undefined>(undefined)
const SELECTED_COLOR = '#ff5a36'
const HOVER_COLOR = '#20bfa9'

interface GeometryMeshProps {
  model: GeometryModel
  selectedObjectId: string | null
  hoveredObjectId?: string | null
  onObjectSelect: (id: string, type: 'vertex' | 'edge' | 'face') => void
  onObjectHover?: (id: string | null) => void
  unfoldProgress: number
  unfoldMode?: UnfoldMode
  unfoldNetId?: 'cross' | 'offset' | 'stair'
  stepHighlight?: { vertices: string[]; edges: string[]; faces: string[] }
  stepVisibility?: { vertices: string[]; edges: string[]; faces: string[] }
  waterLevel?: number   // 0-1 experiment fill level
  showLabels?: boolean
  showDimensions?: boolean
  dimensionValues?: boolean
  showFaces?: boolean
  hiddenEdges?: boolean
  is2D?: boolean
  measurementMode?: 'none' | 'distance' | 'angle'
  measurementPoints?: string[]
  givenParams?: string[]
  params?: Record<string, number>
  unit?: string
  accentColor?: string
  edgeWidth?: number
  formulaFaceLabels?: 'total' | 'lateral' | null
  volumeUnitCubeProgress?: number | null
  showCubeDiagonals?: boolean
  showCubeHeights?: boolean
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toV3(v: { x: number; y: number; z: number }): THREE.Vector3 {
  return new THREE.Vector3(v.x, v.y, v.z)
}

function easeInOutCubic(value: number): number {
  return value < 0.5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2
}

function DimensionGuide({
  from,
  to,
  offset,
  label,
  showArrows = true,
  showLine = true,
}: {
  from: THREE.Vector3
  to: THREE.Vector3
  offset: THREE.Vector3
  label: string
  showArrows?: boolean
  showLine?: boolean
}) {
  const start = from.clone().add(offset)
  const end = to.clone().add(offset)
  const direction = end.clone().sub(start)
  const length = direction.length()
  if (length < 0.001) return null
  direction.normalize()
  const arrowLength = Math.min(length * 0.12, Math.max(0.14, length * 0.06))
  const arrowRadius = arrowLength * 0.34
  const up = new THREE.Vector3(0, 1, 0)
  const midpoint = start.clone().add(end).multiplyScalar(0.5)
  const startQuaternion = new THREE.Quaternion().setFromUnitVectors(up, direction.clone().negate())
  const endQuaternion = new THREE.Quaternion().setFromUnitVectors(up, direction)

  return (
    <group renderOrder={8}>
      {showLine && <Line points={[start, end]} color="#1299d4" lineWidth={1.8} depthTest={false} />}
      {showArrows && <>
        <mesh position={start.clone().addScaledVector(direction, arrowLength * 0.45)} quaternion={startQuaternion} renderOrder={9}>
          <coneGeometry args={[arrowRadius, arrowLength, 10]} />
          <meshBasicMaterial color="#1299d4" depthTest={false} />
        </mesh>
        <mesh position={end.clone().addScaledVector(direction, -arrowLength * 0.45)} quaternion={endQuaternion} renderOrder={9}>
          <coneGeometry args={[arrowRadius, arrowLength, 10]} />
          <meshBasicMaterial color="#1299d4" depthTest={false} />
        </mesh>
      </>}
      <Html position={midpoint} center zIndexRange={[910, 100]}>
        <span className="geometry-dimension-label">{label}</span>
      </Html>
    </group>
  )
}

function dimensionOffsetForEdge(
  from: THREE.Vector3,
  to: THREE.Vector3,
  center: THREE.Vector3,
  distance: number,
): THREE.Vector3 {
  const direction = to.clone().sub(from).normalize()
  const radial = from.clone().add(to).multiplyScalar(0.5).sub(center)
  const perpendicular = radial.sub(direction.multiplyScalar(radial.dot(direction)))
  if (perpendicular.lengthSq() < 0.0001) {
    const fallback = direction.clone().cross(new THREE.Vector3(0, 1, 0))
    if (fallback.lengthSq() < 0.0001) fallback.copy(direction).cross(new THREE.Vector3(1, 0, 0))
    return fallback.normalize().multiplyScalar(distance)
  }
  return perpendicular.normalize().multiplyScalar(distance)
}

type CuboidFaceRole = 'front' | 'right' | 'back' | 'left' | 'top' | 'bottom'

function cuboidFaceRole(
  face: GeometryFace,
  allVertices: Record<string, GeometryVertex>,
): CuboidFaceRole | null {
  if (face.type === 'top') return 'top'
  if (face.type === 'base') return 'bottom'

  const positions = face.vertices.flatMap((id) => {
    const vertex = allVertices[id]
    return vertex ? [vertex.position] : []
  })
  if (positions.length < 3) return null

  const all = Object.values(allVertices).map((vertex) => vertex.position)
  const xMin = Math.min(...all.map((p) => p.x))
  const xMax = Math.max(...all.map((p) => p.x))
  const zMin = Math.min(...all.map((p) => p.z))
  const zMax = Math.max(...all.map((p) => p.z))
  const avgX = positions.reduce((sum, p) => sum + p.x, 0) / positions.length
  const avgZ = positions.reduce((sum, p) => sum + p.z, 0) / positions.length

  if (Math.abs(avgZ - zMin) <= Math.abs(avgX - xMax)
    && Math.abs(avgZ - zMin) <= Math.abs(avgZ - zMax)
    && Math.abs(avgZ - zMin) <= Math.abs(avgX - xMin)) return 'front'
  if (Math.abs(avgX - xMax) <= Math.abs(avgZ - zMax)
    && Math.abs(avgX - xMax) <= Math.abs(avgX - xMin)) return 'right'
  if (Math.abs(avgZ - zMax) <= Math.abs(avgX - xMin)) return 'back'
  return 'left'
}

/**
 * Reproduce the reference cuboid nets: four side faces form one connected
 * horizontal strip in the order left-front-right-back; in the full net the
 * top and bottom faces attach to the front face.
 */
export function unfoldedVertexPosition(
  face: GeometryFace,
  vertex: GeometryVertex,
  allVertices: Record<string, GeometryVertex>,
  mode: UnfoldMode,
  progress: number,
  netId: 'cross' | 'offset' | 'stair' = 'cross',
): THREE.Vector3 {
  const original = toV3(vertex.position)
  if (progress <= 0 || mode === 'closed') return original

  const positions = Object.values(allVertices).map((v) => v.position)
  const xMin = Math.min(...positions.map((p) => p.x))
  const xMax = Math.max(...positions.map((p) => p.x))
  const yMin = Math.min(...positions.map((p) => p.y))
  const yMax = Math.max(...positions.map((p) => p.y))
  const zMin = Math.min(...positions.map((p) => p.z))
  const zMax = Math.max(...positions.map((p) => p.z))
  const length = xMax - xMin
  const width = zMax - zMin
  const height = yMax - yMin
  const centerX = (xMin + xMax) / 2
  const centerY = (yMin + yMax) / 2
  const centerZ = (zMin + zMax) / 2
  const stripWidth = length * 2 + width * 2
  const stripLeft = centerX - stripWidth / 2
  const leftStart = stripLeft
  const frontStart = leftStart + width
  const rightStart = frontStart + length
  const backStart = rightStart + width
  const role = cuboidFaceRole(face, allVertices)

  if (mode === 'full' && length === width && width === height) {
    const cellsByNet: Record<typeof netId, Record<CuboidFaceRole, readonly [number, number]>> = {
      cross: { top: [1, 0], left: [0, 1], front: [1, 1], right: [2, 1], back: [3, 1], bottom: [1, 2] },
      offset: { top: [0, 0], left: [0, 1], front: [1, 1], right: [2, 1], back: [3, 1], bottom: [2, 2] },
      stair: { top: [0, 0], left: [1, 0], front: [1, 1], right: [2, 1], bottom: [2, 2], back: [3, 2] },
    }
    const cells = cellsByNet[netId]
    const maxRow = Math.max(...Object.values(cells).map(([, row]) => row))
    const minColumn = Math.min(...Object.values(cells).map(([column]) => column))
    const maxColumn = Math.max(...Object.values(cells).map(([column]) => column))
    const gridWidth = (maxColumn - minColumn + 1) * length
    const gridLeft = centerX - gridWidth / 2

    const targetForNet = (point: THREE.Vector3): THREE.Vector3 => {
      if (!role) return point.clone()
      const [column, row] = cells[role]
      const left = gridLeft + (column - minColumn) * length
      const bottom = centerY + (maxRow - row - maxRow / 2) * length
      const xLocal = point.x - xMin
      const yLocal = point.y - yMin
      const zLocal = point.z - zMin
      let u = xLocal
      let v = yLocal
      if (role === 'right') u = zLocal
      if (role === 'back') u = length - xLocal
      if (role === 'left') u = length - zLocal
      if (role === 'top') v = zLocal
      if (role === 'bottom') v = length - zLocal
      return new THREE.Vector3(left + u, bottom + v, centerZ)
    }

    const closedPoints = face.vertices.flatMap((id) => {
      const item = allVertices[id]
      return item ? [toV3(item.position)] : []
    })
    if (closedPoints.length < 3) return original
    const openPoints = closedPoints.map(targetForNet)
    const closedCenter = closedPoints.reduce((sum, point) => sum.add(point), new THREE.Vector3()).multiplyScalar(1 / closedPoints.length)
    const openCenter = openPoints.reduce((sum, point) => sum.add(point), new THREE.Vector3()).multiplyScalar(1 / openPoints.length)
    const index = face.vertices.indexOf(vertex.id)
    const open = openPoints[index] ?? targetForNet(original)
    const centeredClosed = original.clone().sub(closedCenter)
    const centeredOpen = open.clone().sub(openCenter)
    return centeredClosed.lerp(centeredOpen, progress).add(closedCenter.clone().lerp(openCenter, progress))
  }

  const targetFor = (point: THREE.Vector3): THREE.Vector3 => {
    const target = point.clone()
    switch (role) {
      case 'front':
        return target.set(frontStart + (point.x - xMin), centerY + (point.y - centerY), centerZ)
      case 'right':
        return target.set(rightStart + (point.z - zMin), centerY + (point.y - centerY), centerZ)
      case 'back':
        return target.set(backStart + (xMax - point.x), centerY + (point.y - centerY), centerZ)
      case 'left':
        return target.set(leftStart + (zMax - point.z), centerY + (point.y - centerY), centerZ)
      case 'top':
        return mode === 'full'
          ? target.set(frontStart + (point.x - xMin), centerY + height / 2 + (point.z - zMin), centerZ)
          : target
      case 'bottom':
        return mode === 'full'
          ? target.set(frontStart + (point.x - xMin), centerY - height / 2 - (point.z - zMin), centerZ)
          : target
      default:
        return target
    }
  }

  const closedPoints = face.vertices.flatMap((id) => {
    const item = allVertices[id]
    return item ? [toV3(item.position)] : []
  })
  if (closedPoints.length < 3) return original
  const openPoints = closedPoints.map(targetFor)
  const closedCenter = closedPoints.reduce((sum, point) => sum.add(point), new THREE.Vector3()).multiplyScalar(1 / closedPoints.length)
  const openCenter = openPoints.reduce((sum, point) => sum.add(point), new THREE.Vector3()).multiplyScalar(1 / openPoints.length)

  const orientation = (points: THREE.Vector3[]): THREE.Quaternion => {
    const xAxis = points[1]!.clone().sub(points[0]!).normalize()
    const normal = points[1]!.clone().sub(points[0]!)
      .cross(points[2]!.clone().sub(points[0]!))
      .normalize()
    const yAxis = normal.clone().cross(xAxis).normalize()
    return new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(xAxis, yAxis, normal),
    )
  }

  const eased = easeInOutCubic(progress)
  const closedRotation = orientation(closedPoints)
  const rotation = closedRotation.clone().slerp(orientation(openPoints), eased)
  const local = original.clone().sub(closedCenter).applyQuaternion(closedRotation.clone().invert())
  const center = closedCenter.clone().lerp(openCenter, eased)
  return center.add(local.applyQuaternion(rotation))
}

export function unfoldedPrismVertexPosition(
  face: GeometryFace,
  vertex: GeometryVertex,
  allVertices: Record<string, GeometryVertex>,
  allFaces: GeometryFace[],
  mode: UnfoldMode,
  progress: number,
): THREE.Vector3 {
  const original = toV3(vertex.position)
  if (progress <= 0 || mode === 'closed') return original

  const baseIds = allFaces.find((item) => item.type === 'base')?.vertices
  const topIds = allFaces.find((item) => item.type === 'top')?.vertices
  if (!baseIds || !topIds || baseIds.length !== topIds.length) return original
  const basePoints = baseIds.map((id) => allVertices[id]?.position)
  if (basePoints.some((point) => !point)) return original

  const lengths = baseIds.map((_, index) => {
    const start = basePoints[index]!
    const end = basePoints[(index + 1) % baseIds.length]!
    return Math.hypot(end.x - start.x, end.z - start.z)
  })
  const perimeter = lengths.reduce((sum, length) => sum + length, 0)
  const positions = Object.values(allVertices).map((item) => item.position)
  const xMin = Math.min(...positions.map((point) => point.x))
  const xMax = Math.max(...positions.map((point) => point.x))
  const yMin = Math.min(...positions.map((point) => point.y))
  const yMax = Math.max(...positions.map((point) => point.y))
  const zMin = Math.min(...positions.map((point) => point.z))
  const zMax = Math.max(...positions.map((point) => point.z))
  const centerX = (xMin + xMax) / 2
  const centerY = (yMin + yMax) / 2
  const centerZ = (zMin + zMax) / 2
  const stripLeft = centerX - perimeter / 2

  const baseIndexFor = (id: string) => {
    const bottomIndex = baseIds.indexOf(id)
    return bottomIndex >= 0 ? bottomIndex : topIds.indexOf(id)
  }
  const edgeIndex = face.type === 'lateral'
    ? baseIds.findIndex((id, index) => face.vertices.includes(id)
      && face.vertices.includes(baseIds[(index + 1) % baseIds.length]!))
    : -1
  const first = basePoints[0]!
  const second = basePoints[1]!
  const dx = (second.x - first.x) / lengths[0]!
  const dz = (second.z - first.z) / lengths[0]!
  const centroid = basePoints.reduce((sum, point) => ({ x: sum.x + point!.x, z: sum.z + point!.z }), { x: 0, z: 0 })
  const interiorSide = Math.sign(dx * (centroid.z / basePoints.length - first.z)
    - dz * (centroid.x / basePoints.length - first.x)) || 1

  const targetFor = (item: GeometryVertex) => {
    const point = item.position
    if (face.type === 'lateral' && edgeIndex >= 0) {
      const baseIndex = baseIndexFor(item.id)
      const nextIndex = (edgeIndex + 1) % baseIds.length
      const startX = stripLeft + lengths.slice(0, edgeIndex).reduce((sum, length) => sum + length, 0)
      const x = baseIndex === edgeIndex ? startX : baseIndex === nextIndex ? startX + lengths[edgeIndex]! : point.x
      return new THREE.Vector3(x, centerY + (topIds.includes(item.id) ? 1 : -1) * (yMax - yMin) / 2, centerZ)
    }
    if ((face.type === 'base' || face.type === 'top') && mode === 'full') {
      const relativeX = point.x - first.x
      const relativeZ = point.z - first.z
      const along = relativeX * dx + relativeZ * dz
      const inward = interiorSide * (dx * relativeZ - dz * relativeX)
      const isTop = face.type === 'top'
      return new THREE.Vector3(stripLeft + along, centerY + (isTop ? 1 : -1) * ((yMax - yMin) / 2 + inward), centerZ)
    }
    return toV3(point)
  }

  // Shared vertices follow the same path on adjacent faces, keeping the net connected while opening.
  return original.lerp(targetFor(vertex), easeInOutCubic(progress))
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

interface VertexSphereProps {
  vertexId: string
  position: THREE.Vector3
  selected: boolean
  hovered?: boolean
  onObjectSelect: (id: string, type: 'vertex' | 'edge' | 'face') => void
  onObjectHover?: (id: string | null) => void
  isStepHighlight?: boolean
  isMeasureSelected?: boolean
  radius?: number
}

function VertexSphere({ vertexId, position, selected, hovered = false, onObjectSelect, onObjectHover, isStepHighlight, isMeasureSelected, radius = 0.08 }: VertexSphereProps) {
  const meshRef = useRef<THREE.Mesh>(null)
  const accentColor = useContext(AccentColorContext)
  const color = selected ? SELECTED_COLOR : hovered ? HOVER_COLOR : isMeasureSelected ? '#a78bfa' : isStepHighlight ? '#fb923c' : accentColor ?? '#38bdf8'
  const emissiveIntensity = selected ? 1.15 : hovered ? 0.72 : isMeasureSelected ? 0.7 : isStepHighlight ? 1.0 : 0.25
  const displayRadius = radius * (selected ? 1.35 : hovered ? 1.18 : 1)

  const handleClick = (event: { stopPropagation: () => void }) => {
    event.stopPropagation()
    onObjectSelect(vertexId, 'vertex')
  }

  return (
    <group
      position={position}
      onPointerOver={(event) => { event.stopPropagation(); onObjectHover?.(vertexId) }}
      onPointerOut={(event) => { event.stopPropagation(); onObjectHover?.(null) }}
    >
      <mesh ref={meshRef} onClick={handleClick}>
        <sphereGeometry args={[displayRadius, 18, 18]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={emissiveIntensity} roughness={0.3} metalness={0.4} />
      </mesh>
      <mesh onClick={handleClick}>
        <sphereGeometry args={[radius * 3.2, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}

interface FaceMeshProps {
  faceId: string
  positions: THREE.Vector3[]
  selected: boolean
  hovered?: boolean
  onObjectSelect: (id: string, type: 'vertex' | 'edge' | 'face') => void
  onObjectHover?: (id: string | null) => void
  isStepHighlight?: boolean
  depthMask?: boolean
  visibleFace?: boolean
  opacity?: number
  showOutline?: boolean
}

function FaceMesh({
  faceId,
  positions,
  selected,
  hovered = false,
  onObjectSelect,
  onObjectHover,
  isStepHighlight,
  depthMask = false,
  visibleFace = true,
  opacity = 1,
  showOutline = false,
}: FaceMeshProps) {
  const accentColor = useContext(AccentColorContext)
  const geometry = useMemo(() => {
    if (positions.length < 3) return null
    const geo = new THREE.BufferGeometry()

    if (positions.length === 3) {
      // Triangle
      const verts = new Float32Array([
        positions[0]!.x, positions[0]!.y, positions[0]!.z,
        positions[1]!.x, positions[1]!.y, positions[1]!.z,
        positions[2]!.x, positions[2]!.y, positions[2]!.z,
      ])
      geo.setAttribute('position', new THREE.BufferAttribute(verts, 3))
      geo.setIndex([0, 1, 2])
    } else {
      // Polygon: fan triangulation from first vertex
      const verts: number[] = []
      for (const p of positions) {
        verts.push(p.x, p.y, p.z)
      }
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3))
      const indices: number[] = []
      for (let i = 1; i < positions.length - 1; i++) {
        indices.push(0, i, i + 1)
      }
      geo.setIndex(indices)
    }

    geo.computeVertexNormals()
    return geo
  }, [positions])

  // Dispose previous geometry to free GPU memory when positions change or component unmounts
  useEffect(() => {
    return () => {
      geometry?.dispose()
    }
  }, [geometry])

  if (!geometry) return null

  const materialOpacity = (selected ? 0.7 : hovered ? 0.42 : isStepHighlight ? 0.65 : 0.22) * opacity
  const color = selected ? SELECTED_COLOR : hovered ? HOVER_COLOR : isStepHighlight ? '#fbbf24' : accentColor ?? '#0ea5e9'

  return (
    <group>
      {depthMask && (
        <mesh geometry={geometry} renderOrder={-1}>
          <meshBasicMaterial colorWrite={false} depthWrite={true} side={THREE.DoubleSide} />
        </mesh>
      )}
      {visibleFace && (
        <mesh
          geometry={geometry}
          onClick={(e) => {
            e.stopPropagation()
            onObjectSelect(faceId, 'face')
          }}
          onPointerOver={(e) => { e.stopPropagation(); onObjectHover?.(faceId) }}
          onPointerOut={(e) => { e.stopPropagation(); onObjectHover?.(null) }}
        >
          <meshStandardMaterial
            color={color}
            emissive={selected ? SELECTED_COLOR : hovered ? HOVER_COLOR : isStepHighlight ? '#d97706' : undefined}
            emissiveIntensity={selected ? 0.55 : hovered ? 0.22 : isStepHighlight ? 0.3 : 0}
            transparent
            opacity={materialOpacity}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}
      {showOutline && opacity > 0.02 && positions.length >= 3 && (
        <Line
          points={[...positions, positions[0]!]}
          color={selected ? '#ff3d16' : hovered ? '#0f9f8d' : accentColor ?? '#67e8f9'}
          lineWidth={selected ? 3.8 : hovered ? 2.4 : 1.5}
          transparent
          opacity={opacity}
          depthTest={false}
          renderOrder={2}
        />
      )}
    </group>
  )
}

function faceFormulaNumber(
  face: GeometryFace,
  allVertices: Record<string, GeometryVertex>,
  mode: 'total' | 'lateral',
): string | null {
  const role = cuboidFaceRole(face, allVertices)
  const numberByRole: Record<CuboidFaceRole, string> = {
    left: '(1)',
    front: '(2)',
    right: '(3)',
    back: '(4)',
    top: '(5)',
    bottom: '(6)',
  }
  if (!role) return null
  if (mode === 'lateral' && (role === 'top' || role === 'bottom')) return null
  return numberByRole[role]
}

function cuboidEdgeDimensionLabel(
  from: GeometryVertex,
  to: GeometryVertex,
): 'a' | 'b' | 'c' | null {
  const delta = {
    x: Math.abs(from.position.x - to.position.x),
    y: Math.abs(from.position.y - to.position.y),
    z: Math.abs(from.position.z - to.position.z),
  }
  if (delta.x > 0.0001) return 'a'
  if (delta.z > 0.0001) return 'b'
  if (delta.y > 0.0001) return 'c'
  return null
}

function FaceFormulaLabel({
  label,
  positions,
}: {
  label: string
  positions: THREE.Vector3[]
}) {
  if (positions.length === 0) return null
  const center = positions
    .reduce((sum, point) => sum.add(point), new THREE.Vector3())
    .multiplyScalar(1 / positions.length)

  return (
    <Html
      position={[center.x, center.y, center.z + 0.08]}
      center
      zIndexRange={[900, 100]}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: '28px',
          height: '22px',
          padding: '0 6px',
          borderRadius: '999px',
          border: '1px solid rgba(125, 211, 252, 0.75)',
          background: 'rgba(2, 6, 23, 0.78)',
          color: '#bfdbfe',
          fontSize: '16px',
          fontFamily: 'ui-monospace, monospace',
          fontWeight: 900,
          lineHeight: 1,
          pointerEvents: 'none',
          userSelect: 'none',
          textShadow: '0 1px 4px #000',
          boxShadow: '0 0 12px rgba(56, 189, 248, 0.25)',
        }}
      >
        {label}
      </span>
    </Html>
  )
}

// ---------------------------------------------------------------------------
// Curved shape renderers (cylinder / cone / sphere)
// ---------------------------------------------------------------------------

function CylinderShape({
  model,
  selectedObjectId,
  hoveredObjectId,
  onObjectSelect,
  onObjectHover,
  stepHighlightFaces = [],
  depthMask = false,
  adaptiveEdges = false,
  showFaces = true,
  unit = 'cm',
  unfoldMode = 'closed',
  unfoldProgress = 0,
}: {
  model: GeometryModel
  selectedObjectId: string | null
  hoveredObjectId: string | null
  onObjectSelect: (id: string, type: 'vertex' | 'edge' | 'face') => void
  onObjectHover?: (id: string | null) => void
  stepHighlightFaces?: string[]
  depthMask?: boolean
  adaptiveEdges?: boolean
  showFaces?: boolean
  unit?: string
  unfoldMode?: UnfoldMode
  unfoldProgress?: number
}) {
  const accentColor = useContext(AccentColorContext)
  const r = model.spec.params.r ?? 1
  const h = model.spec.params.h ?? 1

  // Top circle: always fully solid (camera elevated — full top ellipse visible)
  const topCirclePts = useMemo(() => Array.from({ length: 65 }, (_, i) => {
    const a = (i / 64) * Math.PI * 2
    return new THREE.Vector3(r * Math.cos(a), h / 2, r * Math.sin(a))
  }), [r, h])
  const bottomCirclePts = useMemo(() => topCirclePts.map((point) => new THREE.Vector3(point.x, -h / 2, point.z)), [topCirclePts, h])

  // Bottom circle: front arc z>0 (solid), back arc z<0 (dashed)
  // θ ∈ [0,π] → sin>0 → z>0 = front visible; θ ∈ [π,2π] → sin<0 → z<0 = hidden
  const bottomFrontArc = useMemo(() => Array.from({ length: 33 }, (_, i) => {
    const a = (i / 32) * Math.PI
    return new THREE.Vector3(r * Math.cos(a), -h / 2, r * Math.sin(a))
  }), [r, h])

  const bottomBackArc = useMemo(() => Array.from({ length: 33 }, (_, i) => {
    const a = Math.PI + (i / 32) * Math.PI
    return new THREE.Vector3(r * Math.cos(a), -h / 2, r * Math.sin(a))
  }), [r, h])

  const faceColor = (faceId: string) => {
    if (selectedObjectId === faceId) return SELECTED_COLOR
    if (hoveredObjectId === faceId) return HOVER_COLOR
    return stepHighlightFaces.includes(faceId) ? '#fbbf24' : accentColor ?? '#0ea5e9'
  }
  const faceOpacity = (faceId: string) => {
    if (selectedObjectId === faceId) return 0.72
    if (hoveredObjectId === faceId) return 0.48
    if (faceId === 'lateral') return stepHighlightFaces.includes(faceId) ? 0.65 : 0.18
    return stepHighlightFaces.includes(faceId) ? 0.65 : 0.22
  }

  const edgeColor = accentColor ?? '#22d3ee'

  if (unfoldMode !== 'closed' && unfoldProgress >= 0.5) {
    const width = Math.PI * 2 * r
    const stripOnly = unfoldMode === 'strip'
    const totalHeight = stripOnly ? h : h + 4 * r
    const scale = (Math.max(2 * r, h) * 1.7) / Math.max(width, totalHeight)
    const rectangle = [
      new THREE.Vector3(-width / 2, -h / 2, 0.02),
      new THREE.Vector3(width / 2, -h / 2, 0.02),
      new THREE.Vector3(width / 2, h / 2, 0.02),
      new THREE.Vector3(-width / 2, h / 2, 0.02),
      new THREE.Vector3(-width / 2, -h / 2, 0.02),
    ]
    const circle = Array.from({ length: 65 }, (_, index) => {
      const angle = (index / 64) * Math.PI * 2
      return new THREE.Vector3(r * Math.cos(angle), r * Math.sin(angle), 0.02)
    })
    const faceEvents = (id: string) => ({
      onClick: (event: { stopPropagation: () => void }) => { event.stopPropagation(); onObjectSelect(id, 'face') },
      onPointerOver: (event: { stopPropagation: () => void }) => { event.stopPropagation(); onObjectHover?.(id) },
      onPointerOut: (event: { stopPropagation: () => void }) => { event.stopPropagation(); onObjectHover?.(null) },
    })

    return (
      <group position={[0, h / 2, 0]} scale={[scale, scale, scale]}>
        {showFaces && (
          <mesh {...faceEvents('lateral')}>
            <planeGeometry args={[width, h]} />
            <meshStandardMaterial color={faceColor('lateral')} transparent opacity={Math.min(1, faceOpacity('lateral') + 0.2)} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        )}
        <Line points={rectangle} color={faceColor('lateral')} lineWidth={2} />
        <Html zIndexRange={[10, 0]} position={[0, 0, 0.05]} center><span className="geometry-net-label">2πR</span></Html>
        <Html zIndexRange={[10, 0]} position={[width / 2 + 0.32, 0, 0]} center><span className="geometry-net-label">h</span></Html>
        {!stripOnly && ([
          { id: 'top', y: h / 2 + r },
          { id: 'bottom', y: -h / 2 - r },
        ] as const).map((cap) => (
          <group key={cap.id} position={[0, cap.y, 0]}>
            {showFaces && (
              <mesh {...faceEvents(cap.id)}>
                <circleGeometry args={[r, 48]} />
                <meshStandardMaterial color={faceColor(cap.id)} transparent opacity={Math.min(1, faceOpacity(cap.id) + 0.25)} side={THREE.DoubleSide} depthWrite={false} />
              </mesh>
            )}
            <Line points={circle} color={faceColor(cap.id)} lineWidth={2} />
          </group>
        ))}
      </group>
    )
  }

  return (
    <group position={[0, h / 2, 0]}>
      {depthMask && (
        <>
          <mesh position={[0, -h / 2, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
            <circleGeometry args={[r, 32]} />
            <meshBasicMaterial colorWrite={false} depthWrite={true} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, h / 2, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={-1}>
            <circleGeometry args={[r, 32]} />
            <meshBasicMaterial colorWrite={false} depthWrite={true} side={THREE.DoubleSide} />
          </mesh>
          <mesh renderOrder={-1}>
            <cylinderGeometry args={[r, r, h, 32, 1, false]} />
            <meshBasicMaterial colorWrite={false} depthWrite={true} side={THREE.DoubleSide} />
          </mesh>
          {!adaptiveEdges && <>
          {/* 2D outlines: top circle fully solid (fully visible from elevated camera) */}
          <Line points={topCirclePts} color={edgeColor} lineWidth={1.5} />
          {/* 2D outlines: bottom circle — front arc solid, back arc dashed (depthTest=false to show through cylinder wall) */}
          <Line points={bottomFrontArc} color={edgeColor} lineWidth={1.5} />
          <Line points={bottomBackArc} color={edgeColor} lineWidth={1.5} dashed dashSize={0.1} gapSize={0.07} depthTest={false} />
          {/* 2D outlines: vertical silhouette lines always solid (outermost visible edges) */}
          <Line points={[new THREE.Vector3(-r, -h / 2, 0), new THREE.Vector3(-r, h / 2, 0)]} color={edgeColor} lineWidth={1.5} />
          <Line points={[new THREE.Vector3(r, -h / 2, 0), new THREE.Vector3(r, h / 2, 0)]} color={edgeColor} lineWidth={1.5} />
          {/* 2D radius line: center of bottom circle → right rim (solid, visible) */}
          <Line points={[new THREE.Vector3(0, -h / 2, 0), new THREE.Vector3(r, -h / 2, 0)]} color="#fbbf24" lineWidth={1.5} />
          {/* 2D radius line: center → left rim (dashed — other half of diameter, horizontal, clearly visible) */}
          <Line points={[new THREE.Vector3(0, -h / 2, 0), new THREE.Vector3(-r, -h / 2, 0)]} color="#fbbf24" lineWidth={1.5} dashed dashSize={0.1} gapSize={0.07} depthTest={false} />
          <Html zIndexRange={[10, 0]} position={[r / 2, -h / 2 + 0.18, 0]} center>
            <span style={{
              color: '#fbbf24',
              fontSize: '18px',
              fontFamily: 'ui-monospace, monospace',
              fontWeight: 'bold',
              background: 'rgba(0,0,0,0.65)',
              padding: '1px 5px',
              borderRadius: '4px',
              userSelect: 'none',
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              textShadow: '0 1px 3px #000',
            }}>
              R = {r} {unit}
            </span>
          </Html>
          </>}
        </>
      )}
      {adaptiveEdges && [topCirclePts, bottomCirclePts].map((points, index) => (
        <group key={index}>
          <Line points={points} color={edgeColor} lineWidth={1.5} dashed dashSize={0.1} gapSize={0.07} depthTest={false} renderOrder={0} />
          <Line points={points} color={edgeColor} lineWidth={1.5} depthTest renderOrder={1} />
        </group>
      ))}
      {showFaces && (
        <>
          {/* bottom disk — at local y=-h/2, world y=0. Normal points DOWN (-Y, outward)
              so lighting reads correctly. DoubleSide keeps the fill colored like other shapes. */}
          <mesh position={[0, -h / 2, 0]} rotation={[Math.PI / 2, 0, 0]} onClick={(e) => { e.stopPropagation(); onObjectSelect('bottom', 'face') }} onPointerOver={(e) => { e.stopPropagation(); onObjectHover?.('bottom') }} onPointerOut={(e) => { e.stopPropagation(); onObjectHover?.(null) }}>
            <circleGeometry args={[r, 32]} />
            <meshStandardMaterial color={faceColor('bottom')} transparent opacity={faceOpacity('bottom')} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          {/* top disk — at local y=h/2, world y=h. Normal points UP (+Y, outward). */}
          <mesh position={[0, h / 2, 0]} rotation={[-Math.PI / 2, 0, 0]} onClick={(e) => { e.stopPropagation(); onObjectSelect('top', 'face') }} onPointerOver={(e) => { e.stopPropagation(); onObjectHover?.('top') }} onPointerOut={(e) => { e.stopPropagation(); onObjectHover?.(null) }}>
            <circleGeometry args={[r, 32]} />
            <meshStandardMaterial color={faceColor('top')} transparent opacity={faceOpacity('top')} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          {/* lateral surface — FrontSide only; DoubleSide would stack front+back layers making it appear solid */}
          <mesh onClick={(e) => { e.stopPropagation(); onObjectSelect('lateral', 'face') }} onPointerOver={(e) => { e.stopPropagation(); onObjectHover?.('lateral') }} onPointerOut={(e) => { e.stopPropagation(); onObjectHover?.(null) }}>
            <cylinderGeometry args={[r, r, h, 32, 1, true]} />
            <meshStandardMaterial color={faceColor('lateral')} transparent opacity={faceOpacity('lateral')} side={THREE.FrontSide} depthWrite={false} />
          </mesh>
        </>
      )}
    </group>
  )
}

function ConeShape({
  model,
  selectedObjectId,
  hoveredObjectId,
  onObjectSelect,
  onObjectHover,
  stepHighlightFaces = [],
  depthMask = false,
  adaptiveEdges = false,
  showFaces = true,
  unit = 'cm',
  unfoldMode = 'closed',
  unfoldProgress = 0,
}: {
  model: GeometryModel
  selectedObjectId: string | null
  hoveredObjectId: string | null
  onObjectSelect: (id: string, type: 'vertex' | 'edge' | 'face') => void
  onObjectHover?: (id: string | null) => void
  stepHighlightFaces?: string[]
  depthMask?: boolean
  adaptiveEdges?: boolean
  showFaces?: boolean
  unit?: string
  unfoldMode?: UnfoldMode
  unfoldProgress?: number
}) {
  const accentColor = useContext(AccentColorContext)
  const r = model.spec.params.r ?? 1
  const h = model.spec.params.h ?? 1
  const slantHeight = Math.sqrt(r * r + h * h)
  const sectorAngle = Math.min(Math.PI * 2, (Math.PI * 2 * r) / slantHeight)
  const sectorStart = -Math.PI / 2 - sectorAngle / 2
  const sectorEnd = sectorStart + sectorAngle

  const sectorShape = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(0, 0)
    shape.lineTo(slantHeight * Math.cos(sectorStart), slantHeight * Math.sin(sectorStart))
    shape.absarc(0, 0, slantHeight, sectorStart, sectorEnd, false)
    shape.lineTo(0, 0)
    return shape
  }, [sectorEnd, sectorStart, slantHeight])

  const sectorOutline = useMemo(() => {
    const points = [new THREE.Vector3(0, 0, 0.02)]
    for (let index = 0; index <= 64; index += 1) {
      const angle = sectorStart + (sectorAngle * index) / 64
      points.push(new THREE.Vector3(slantHeight * Math.cos(angle), slantHeight * Math.sin(angle), 0.02))
    }
    points.push(new THREE.Vector3(0, 0, 0.02))
    return points
  }, [sectorAngle, sectorStart, slantHeight])

  // Base circle: front arc z>0 (solid), back arc z<0 (dashed)
  const baseFrontArc = useMemo(() => Array.from({ length: 33 }, (_, i) => {
    const a = (i / 32) * Math.PI
    return new THREE.Vector3(r * Math.cos(a), 0, r * Math.sin(a))
  }), [r])

  const baseBackArc = useMemo(() => Array.from({ length: 33 }, (_, i) => {
    const a = Math.PI + (i / 32) * Math.PI
    return new THREE.Vector3(r * Math.cos(a), 0, r * Math.sin(a))
  }), [r])

  const baseCirclePts = useMemo(() => Array.from({ length: 65 }, (_, i) => {
    const a = (i / 64) * Math.PI * 2
    return new THREE.Vector3(r * Math.cos(a), 0, r * Math.sin(a))
  }), [r])

  const faceColor = (faceId: string) => {
    if (selectedObjectId === faceId) return SELECTED_COLOR
    if (hoveredObjectId === faceId) return HOVER_COLOR
    return stepHighlightFaces.includes(faceId) ? '#fbbf24' : accentColor ?? '#0ea5e9'
  }
  const faceOpacity = (faceId: string) => {
    if (selectedObjectId === faceId) return 0.72
    if (hoveredObjectId === faceId) return 0.48
    if (faceId === 'lateral') return stepHighlightFaces.includes(faceId) ? 0.65 : 0.18
    return stepHighlightFaces.includes(faceId) ? 0.65 : 0.22
  }

  const edgeColor = accentColor ?? '#22d3ee'
  const faceEvents = (id: string) => ({
    onClick: (event: { stopPropagation: () => void }) => { event.stopPropagation(); onObjectSelect(id, 'face') },
    onPointerOver: (event: { stopPropagation: () => void }) => { event.stopPropagation(); onObjectHover?.(id) },
    onPointerOut: (event: { stopPropagation: () => void }) => { event.stopPropagation(); onObjectHover?.(null) },
  })

  if (unfoldMode !== 'closed' && unfoldProgress >= 0.5) {
    const stripOnly = unfoldMode === 'strip'
    const baseY = -slantHeight - r - 0.35
    const totalHeight = stripOnly ? slantHeight * 1.25 : slantHeight + 2 * r + 0.7
    const scale = (Math.max(2 * r, h) * 1.8) / Math.max(2 * slantHeight, totalHeight)
    const baseOutline = Array.from({ length: 65 }, (_, index) => {
      const angle = (index / 64) * Math.PI * 2
      return new THREE.Vector3(r * Math.cos(angle), r * Math.sin(angle), 0.02)
    })

    return (
      <group position={[0, h / 2, 0]} scale={[scale, scale, scale]}>
        <group>
          {showFaces && (
            <mesh {...faceEvents('lateral')}>
              <shapeGeometry args={[sectorShape, 48]} />
              <meshStandardMaterial color={faceColor('lateral')} transparent opacity={Math.min(1, faceOpacity('lateral') + 0.2)} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
          )}
          <Line points={sectorOutline} color={faceColor('lateral')} lineWidth={2} />
          <Html zIndexRange={[10, 0]} position={[slantHeight * 0.36, -slantHeight * 0.28, 0.05]} center><span className="geometry-net-label">l</span></Html>
          <Html zIndexRange={[10, 0]} position={[0, -slantHeight * 0.72, 0.05]} center><span className="geometry-net-label">cung = 2πR</span></Html>
        </group>
        {!stripOnly && (
          <group position={[0, baseY, 0]}>
            {showFaces && (
              <mesh {...faceEvents('base')}>
                <circleGeometry args={[r, 48]} />
                <meshStandardMaterial color={faceColor('base')} transparent opacity={Math.min(1, faceOpacity('base') + 0.25)} side={THREE.DoubleSide} depthWrite={false} />
              </mesh>
            )}
            <Line points={baseOutline} color={faceColor('base')} lineWidth={2} />
            <Line points={[new THREE.Vector3(0, 0, 0.03), new THREE.Vector3(r, 0, 0.03)]} color="#fbbf24" lineWidth={2} />
            <Html zIndexRange={[10, 0]} position={[r / 2, 0.18, 0.05]} center><span className="geometry-net-label">R</span></Html>
          </group>
        )}
      </group>
    )
  }

  return (
    <group>
      {depthMask && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
            <circleGeometry args={[r, 32]} />
            <meshBasicMaterial colorWrite={false} depthWrite={true} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, h / 2, 0]} renderOrder={-1}>
            <coneGeometry args={[r, h, 32, 1, false]} />
            <meshBasicMaterial colorWrite={false} depthWrite={true} side={THREE.FrontSide} />
          </mesh>
          {!adaptiveEdges && <>
            {/* Fixed outlines belong to the 2D view; orbiting uses depth-tested edges below. */}
            <Line points={baseFrontArc} color={edgeColor} lineWidth={1.5} />
            <Line points={baseBackArc} color={edgeColor} lineWidth={1.5} dashed dashSize={0.1} gapSize={0.07} depthTest={false} />
            <Line points={[new THREE.Vector3(-r, 0, 0), new THREE.Vector3(0, h, 0)]} color={edgeColor} lineWidth={1.5} />
            <Line points={[new THREE.Vector3(r, 0, 0), new THREE.Vector3(0, h, 0)]} color={edgeColor} lineWidth={1.5} />
            <Line points={[new THREE.Vector3(0, 0, 0), new THREE.Vector3(r, 0, 0)]} color="#fbbf24" lineWidth={1.5} />
            <Line points={[new THREE.Vector3(0, 0, 0), new THREE.Vector3(-r, 0, 0)]} color="#fbbf24" lineWidth={1.5} dashed dashSize={0.1} gapSize={0.07} depthTest={false} />
            <Html zIndexRange={[10, 0]} position={[r / 2, 0.18, 0]} center>
              <span style={{
                color: '#fbbf24',
                fontSize: '18px',
                fontFamily: 'ui-monospace, monospace',
                fontWeight: 'bold',
                background: 'rgba(0,0,0,0.65)',
                padding: '1px 5px',
                borderRadius: '4px',
                userSelect: 'none',
                pointerEvents: 'none',
                whiteSpace: 'nowrap',
                textShadow: '0 1px 3px #000',
              }}>
                R = {r} {unit}
              </span>
            </Html>
          </>}
        </>
      )}
      {adaptiveEdges && <>
        <Line points={baseCirclePts} color={edgeColor} lineWidth={1.5} dashed dashSize={0.1} gapSize={0.07} depthTest={false} renderOrder={0} />
        <Line points={baseCirclePts} color={edgeColor} lineWidth={1.5} depthTest renderOrder={1} />
      </>}
      {showFaces && (
        <>
          {/* base disk */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} {...faceEvents('base')}>
            <circleGeometry args={[r, 32]} />
            <meshStandardMaterial color={faceColor('base')} transparent opacity={faceOpacity('base')} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
          {/* lateral surface — FrontSide only; DoubleSide stacks front+back making it appear solid */}
          <mesh position={[0, h / 2, 0]} {...faceEvents('lateral')}>
            <coneGeometry args={[r, h, 32, 1, true]} />
            <meshStandardMaterial color={faceColor('lateral')} transparent opacity={faceOpacity('lateral')} side={THREE.FrontSide} depthWrite={false} />
          </mesh>
        </>
      )}
    </group>
  )
}

function SphereShape({
  model,
  selected,
  hovered,
  onObjectSelect,
  onObjectHover,
  stepHighlightFaces = [],
  is2D = false,
  unit = 'cm',
}: {
  model: GeometryModel
  selected: boolean
  hovered: boolean
  onObjectSelect: (id: string, type: 'vertex' | 'edge' | 'face') => void
  onObjectHover?: (id: string | null) => void
  stepHighlightFaces?: string[]
  is2D?: boolean
  unit?: string
}) {
  const accentColor = useContext(AccentColorContext)
  const r = model.spec.params.r ?? 1
  const isHighlighted = stepHighlightFaces.includes('sphere')
  const color = selected ? SELECTED_COLOR : hovered ? HOVER_COLOR : isHighlighted ? '#fbbf24' : accentColor ?? '#0ea5e9'
  const opacity = selected ? 0.72 : hovered ? 0.48 : isHighlighted ? 0.65 : 0.25
  const edgeColor = accentColor ?? '#22d3ee'

  // Silhouette circle perpendicular to camera dir [0,0.5,1].
  // right=[1,0,0], up=[0,0.894,-0.447] → projects as true circle on screen.
  const silhouettePts = useMemo(() => Array.from({ length: 65 }, (_, i) => {
    const a = (i / 64) * Math.PI * 2
    const c = Math.cos(a), s = Math.sin(a)
    return new THREE.Vector3(r * c, r * s * 0.8944, r * s * (-0.4472))
  }), [r])

  // Equator in XZ plane: front arc z>0 solid, back arc z<0 dashed
  const equatorFront = useMemo(() => Array.from({ length: 33 }, (_, i) => {
    const a = (i / 32) * Math.PI
    return new THREE.Vector3(r * Math.cos(a), 0, r * Math.sin(a))
  }), [r])

  const equatorBack = useMemo(() => Array.from({ length: 33 }, (_, i) => {
    const a = Math.PI + (i / 32) * Math.PI
    return new THREE.Vector3(r * Math.cos(a), 0, r * Math.sin(a))
  }), [r])

  const equator3D = useMemo(() => Array.from({ length: 65 }, (_, i) => {
    const angle = (i / 64) * Math.PI * 2
    return new THREE.Vector3(r * Math.cos(angle), 0, r * Math.sin(angle))
  }), [r])

  const meridian3D = useMemo(() => Array.from({ length: 65 }, (_, i) => {
    const angle = (i / 64) * Math.PI * 2
    return new THREE.Vector3(0, r * Math.cos(angle), r * Math.sin(angle))
  }), [r])

  return (
    <group>
      {is2D && (
        <>
          {/* Depth mask — writes depth so equator dashes render correctly */}
          <mesh renderOrder={-1}>
            <sphereGeometry args={[r, 32, 32]} />
            <meshBasicMaterial colorWrite={false} depthWrite={true} side={THREE.FrontSide} />
          </mesh>
          {/* Silhouette: full solid circle */}
          <Line points={silhouettePts} color={edgeColor} lineWidth={1.5} />
          {/* Equator: front solid, back dashed */}
          <Line points={equatorFront} color={edgeColor} lineWidth={1.5} />
          <Line points={equatorBack} color={edgeColor} lineWidth={1.5} dashed dashSize={0.1} gapSize={0.07} depthTest={false} />
          {/* Radius OM: visible half solid; opposite half only suggests the diameter. */}
          <Line points={[new THREE.Vector3(0, 0, 0), new THREE.Vector3(r, 0, 0)]} color="#fbbf24" lineWidth={1.5} />
          <Line points={[new THREE.Vector3(0, 0, 0), new THREE.Vector3(-r, 0, 0)]} color="#fbbf24" lineWidth={1.5} dashed dashSize={0.1} gapSize={0.07} depthTest={false} />
          <Html zIndexRange={[10, 0]} position={[r / 2, 0.18, 0]} center>
            <span style={{
              color: '#fbbf24',
              fontSize: '18px',
              fontFamily: 'ui-monospace, monospace',
              fontWeight: 'bold',
              background: 'rgba(0,0,0,0.65)',
              padding: '1px 5px',
              borderRadius: '4px',
              userSelect: 'none',
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              textShadow: '0 1px 3px #000',
            }}>
              R = {r} {unit}
            </span>
          </Html>
        </>
      )}
      {!is2D && (
        <>
          {/* Use the sphere depth to split both guides as the camera rotates. */}
          <mesh renderOrder={-1}>
            <sphereGeometry args={[r, 32, 32]} />
            <meshBasicMaterial colorWrite={false} depthWrite side={THREE.FrontSide} />
          </mesh>
          <Line points={equator3D} color={edgeColor} lineWidth={1.15} dashed dashSize={0.1} gapSize={0.07} depthFunc={THREE.GreaterDepth} depthWrite={false} renderOrder={1} transparent opacity={0.62} />
          <Line points={meridian3D} color={edgeColor} lineWidth={1.15} dashed dashSize={0.1} gapSize={0.07} depthFunc={THREE.GreaterDepth} depthWrite={false} renderOrder={1} transparent opacity={0.48} />
          <Line points={equator3D} color={edgeColor} lineWidth={1.5} depthWrite={false} renderOrder={2} />
          <Line points={meridian3D} color={edgeColor} lineWidth={1.5} depthWrite={false} renderOrder={2} />
        </>
      )}
      <mesh
        renderOrder={0}
        onClick={(e) => {
          e.stopPropagation()
          onObjectSelect('sphere', 'face')
        }}
        onPointerOver={(e) => { e.stopPropagation(); onObjectHover?.('sphere') }}
        onPointerOut={(e) => { e.stopPropagation(); onObjectHover?.(null) }}
      >
        <sphereGeometry args={[r, 32, 32]} />
        <meshStandardMaterial
          color={color}
          transparent
          opacity={opacity}
          side={THREE.DoubleSide}
          depthTest={is2D}
          depthWrite={false}
          wireframe={false}
        />
      </mesh>
    </group>
  )
}

// ---------------------------------------------------------------------------
// Flat circle / sector renderer (for 2D circle shapes)
// ---------------------------------------------------------------------------

function FlatCircleShape({
  model,
  selected,
  onObjectSelect,
}: {
  model: GeometryModel
  selected: boolean
  onObjectSelect: (id: string, type: 'vertex' | 'edge' | 'face') => void
}) {
  const r = model.spec.params.r ?? 3
  const isSector = model.spec.shape === 'sector'
  const angleDeg = model.spec.params.a2 ?? 90
  const thetaLength = (angleDeg * Math.PI) / 180

  const fillColor = selected ? '#7dd3fc' : '#0ea5e9'
  const fillOpacity = selected ? 0.5 : 0.25

  return (
    <group>
      {/* Filled face — rotated so it lies flat on XZ plane */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        onClick={(e) => {
          e.stopPropagation()
          onObjectSelect('circle', 'face')
        }}
      >
        <circleGeometry args={isSector ? [r, 64, 0, thetaLength] : [r, 64]} />
        <meshStandardMaterial
          color={fillColor}
          transparent
          opacity={fillOpacity}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {/* Outline ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[r - 0.04, r + 0.04, 64, 1, isSector ? 0 : undefined, isSector ? thetaLength : undefined]} />
        <meshStandardMaterial color="#22d3ee" side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

// ---------------------------------------------------------------------------
// Base face hatching — diagonal lines for 2D textbook style (Vietnamese)
// ---------------------------------------------------------------------------

function pointInPolygon(x: number, z: number, polygon: THREE.Vector3[]): boolean {
  let inside = false
  const n = polygon.length
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = polygon[i]!.x, zi = polygon[i]!.z
    const xj = polygon[j]!.x, zj = polygon[j]!.z
    const intersect = ((zi > z) !== (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)
    if (intersect) inside = !inside
  }
  return inside
}

function BaseHatching({ positions }: { positions: THREE.Vector3[] }) {
  const geometry = useMemo(() => {
    if (positions.length < 3) return null
    const xs = positions.map(p => p.x)
    const zs = positions.map(p => p.z)
    const xmin = Math.min(...xs), xmax = Math.max(...xs)
    const zmin = Math.min(...zs), zmax = Math.max(...zs)
    const y = positions[0]!.y + 0.002  // slight offset above face to avoid z-fight
    const spacing = 0.28
    const pts: number[] = []

    // 45° diagonal lines: x + z = c
    for (let c = xmin + zmin - spacing; c <= xmax + zmax + spacing; c += spacing) {
      const xStart = Math.max(xmin, c - zmax)
      const xEnd = Math.min(xmax, c - zmin)
      if (xEnd - xStart < 0.01) continue
      const midX = (xStart + xEnd) / 2
      const midZ = c - midX
      if (!pointInPolygon(midX, midZ, positions)) continue
      pts.push(xStart, y, c - xStart, xEnd, y, c - xEnd)
    }

    if (!pts.length) return null
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts), 3))
    return geo
  }, [positions])

  useEffect(() => () => { geometry?.dispose() }, [geometry])

  if (!geometry) return null
  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color="#94a3b8" opacity={0.45} transparent />
    </lineSegments>
  )
}

// ---------------------------------------------------------------------------
// Water fill 3D — renders fill level during experiment mode
// ---------------------------------------------------------------------------

// Shapes where water fills the shape itself (not poured into a separate container)
const FILL_SHAPES = new Set(['cylinder', 'cube', 'rectangular_prism', 'triangular_prism', 'quadrilateral_prism', 'sphere'])

function WaterFill3D({ model, waterLevel }: { model: GeometryModel; waterLevel: number }) {
  const wl = Math.max(0, Math.min(1, waterLevel))
  if (wl <= 0.005) return null

  const { spec } = model
  const shape = spec.shape

  // Cone/pyramid experiments pour INTO a separate container — skip 3D fill for those
  if (!FILL_SHAPES.has(shape)) return null
  const r = spec.params.r ?? 1
  const h = spec.params.h ?? 1
  const waterColor = '#60a5fa'
  const mat = { color: waterColor, opacity: 0.55, transparent: true, depthWrite: false, side: THREE.DoubleSide }

  // Clip plane keeps everything with y <= waterY (normal points down, constant = waterY)
  const makeClip = (waterY: number) => [new THREE.Plane(new THREE.Vector3(0, -1, 0), waterY)]

  if (shape === 'cylinder') {
    // mesh group at y=h/2, lateral centered there → world y ∈ [0, h]
    const clipPlanes = makeClip(wl * h)
    return (
      <mesh position={[0, h / 2, 0]}>
        <cylinderGeometry args={[r, r, h, 32, 1, false]} />
        <meshStandardMaterial {...mat} clippingPlanes={clipPlanes} clipShadows={false} />
      </mesh>
    )
  }

  if (shape === 'sphere') {
    // centered at origin: y ∈ [-r, r]
    const clipPlanes = makeClip(-r + wl * 2 * r)
    return (
      <mesh>
        <sphereGeometry args={[r, 32, 32]} />
        <meshStandardMaterial {...mat} clippingPlanes={clipPlanes} clipShadows={false} />
      </mesh>
    )
  }

  if (shape === 'triangular_prism' || shape === 'quadrilateral_prism') {
    return <PrismVolumeFill model={model} progress={wl} />
  }

  // Polyhedral shapes — full bounding box with clip plane at water level
  // (clip plane gives a clean horizontal water surface)
  const verts = Object.values(model.vertices)
  if (!verts.length) return null
  const ys = verts.map(v => v.position.y)
  const xs = verts.map(v => v.position.x)
  const zs = verts.map(v => v.position.z)
  const yMin = Math.min(...ys); const yMax = Math.max(...ys)
  const xMin = Math.min(...xs); const xMax = Math.max(...xs)
  const zMin = Math.min(...zs); const zMax = Math.max(...zs)
  const totalH = yMax - yMin
  if (totalH < 0.005) return null
  const clipPlanes = makeClip(yMin + wl * totalH)
  return (
    <mesh position={[(xMin + xMax) / 2, yMin + totalH / 2, (zMin + zMax) / 2]}>
      <boxGeometry args={[(xMax - xMin) * 0.97, totalH, (zMax - zMin) * 0.97]} />
      <meshStandardMaterial {...mat} clippingPlanes={clipPlanes} clipShadows={false} />
    </mesh>
  )
}

function clampInt(value: number | undefined, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.max(min, Math.min(max, Math.round(value)))
}

export function prismWaterGeometry(model: GeometryModel) {
  const base = model.faces.find((face) => face.type === 'base')
  const top = model.faces.find((face) => face.type === 'top')
  if (!base || !top || base.vertices.length < 3) return null
  const points = base.vertices.map((id) => model.vertices[id]!.position)
  const bottom = points[0]!.y
  const height = model.vertices[top.vertices[0]!]!.position.y - bottom
  // Extrude once along Y. Scaling about the lower base keeps the footprint fixed.
  const shape = new THREE.Shape(points.map(({ x, z }) => new THREE.Vector2(x, -z)))
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false })
  geometry.rotateX(-Math.PI / 2)
  const rim = [...points, points[0]!].map(({ x, z }) => new THREE.Vector3(x, height, z))
  return { geometry, rim, bottom }
}

function PrismVolumeFill({ model, progress }: { model: GeometryModel; progress: number }) {
  const water = useMemo(() => prismWaterGeometry(model), [model])
  useEffect(() => () => water?.geometry.dispose(), [water])
  if (!water || !Number.isFinite(progress) || progress <= 0) return null

  // The prism depth mask hides interior surfaces. Draw the transparent water
  // over it, with separate cap and wall colors and a closed waterline.
  return (
    <group position-y={water.bottom} scale={[1, Math.min(progress, 1), 1]}>
      <mesh geometry={water.geometry} renderOrder={1}>
        <meshBasicMaterial attach="material-0" color="#35d4ed" transparent opacity={0.62} depthTest={false} depthWrite={false} />
        <meshBasicMaterial attach="material-1" color="#0284da" transparent opacity={0.43} depthTest={false} depthWrite={false} />
      </mesh>
      <Line points={water.rim} color="#0078ac" lineWidth={2} depthTest={false} depthWrite={false} transparent renderOrder={2} />
    </group>
  )
}

function UnitCubeStack({
  model,
  params,
  progress,
  unit,
}: {
  model: GeometryModel
  params: Record<string, number | undefined>
  progress: number
  unit: string
}) {
  const isRectangularPrism = model.spec.shape === 'rectangular_prism'
  const cubes = useMemo(() => {
    const verts = Object.values(model.vertices)
    if (verts.length === 0) return []

    const xs = verts.map((v) => v.position.x)
    const ys = verts.map((v) => v.position.y)
    const zs = verts.map((v) => v.position.z)
    const xMin = Math.min(...xs)
    const xMax = Math.max(...xs)
    const yMin = Math.min(...ys)
    const yMax = Math.max(...ys)
    const zMin = Math.min(...zs)
    const zMax = Math.max(...zs)
    const length = xMax - xMin
    const height = yMax - yMin
    const width = zMax - zMin
    if (length <= 0 || height <= 0 || width <= 0) return []

    const shape = model.spec.shape
    const inferredA = Math.max(1, Math.round(length))
    const inferredB = Math.max(1, Math.round(width))
    const inferredC = Math.max(1, Math.round(height))
    const aCount = clampInt(params.a ?? model.spec.params.a, inferredA, 1, 7)
    const bCount = shape === 'cube'
      ? aCount
      : clampInt(params.b ?? model.spec.params.b, inferredB, 1, 6)
    const cCount = shape === 'cube'
      ? aCount
      : clampInt(params.c ?? params.h ?? model.spec.params.c ?? model.spec.params.h, inferredC, 1, 6)
    const dx = length / aCount
    const dy = height / cCount
    const dz = width / bCount
    const total = aCount * bCount * cCount
    const visibleCount = Math.max(1, Math.ceil(total * Math.max(0, Math.min(1, progress))))
    const highlightedOrder = visibleCount === total ? total - Math.ceil(aCount / 2) : visibleCount - 1
    const result: Array<{
      key: string
      position: [number, number, number]
      scale: [number, number, number]
      order: number
      highlighted: boolean
      label?: string
    }> = []

    for (let layer = 0; layer < cCount; layer++) {
      for (let row = 0; row < bCount; row++) {
        for (let col = 0; col < aCount; col++) {
          const order = layer * aCount * bCount + row * aCount + col
          if (order >= visibleCount) continue
          const highlighted = order === highlightedOrder
          const scaleX = isRectangularPrism ? dx : dx * 0.94
          const scaleY = isRectangularPrism ? dy : dy * 0.94
          const scaleZ = isRectangularPrism ? dz : dz * 0.94
          result.push({
            key: `${layer}-${row}-${col}`,
            position: [
              xMin + dx * (col + 0.5),
              yMin + dy * (layer + 0.5),
              zMin + dz * (row + 0.5),
            ],
            scale: [scaleX, scaleY, scaleZ],
            order,
            highlighted,
            label: highlighted ? `1 ${unit || 'đv'}³` : undefined,
          })
        }
      }
    }

    return result
  }, [isRectangularPrism, model, params, progress, unit])

  if (cubes.length === 0) return null

  return (
    <group>
      {cubes.map((cube) => (
        <group key={cube.key} position={cube.position}>
          <mesh renderOrder={4}>
            <boxGeometry args={cube.scale} />
            <meshStandardMaterial
              color={cube.highlighted ? '#facc15' : isRectangularPrism ? '#a5e4cf' : '#34d399'}
              emissive={cube.highlighted ? '#ca8a04' : isRectangularPrism ? '#155c4c' : '#10b981'}
              emissiveIntensity={isRectangularPrism ? 0.15 : cube.highlighted ? 0.75 : 0.45}
              transparent={false}
              opacity={1}
              roughness={0.25}
              depthTest
              depthWrite
            />
            <Edges color={isRectangularPrism ? '#0b6158' : cube.highlighted ? '#fef08a' : '#ecfeff'} lineWidth={cube.highlighted ? 2 : 1.6} />
          </mesh>
          {cube.label && (
            <Html zIndexRange={[850, 100]} position={[0, cube.scale[1] * 0.72, 0]} center>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                whiteSpace: 'nowrap',
                borderRadius: '999px',
                border: '1px solid rgba(134, 239, 172, 0.65)',
                background: 'rgba(2, 6, 23, 0.78)',
                color: '#bbf7d0',
                padding: '2px 7px',
                fontSize: '12px',
                fontFamily: 'ui-monospace, monospace',
                fontWeight: 800,
                pointerEvents: 'none',
                userSelect: 'none',
                textShadow: '0 1px 4px #000',
              }}>
                {cube.label}
              </span>
            </Html>
          )}
        </group>
      ))}
    </group>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function GeometryMesh({
  model,
  selectedObjectId,
  hoveredObjectId = null,
  onObjectSelect,
  onObjectHover,
  unfoldProgress,
  unfoldMode = 'closed',
  unfoldNetId = 'cross',
  stepHighlight,
  stepVisibility,
  waterLevel = 0,
  showLabels = true,
  showDimensions = true,
  dimensionValues = false,
  showFaces = true,
  hiddenEdges = false,
  is2D = false,
  measurementMode = 'none',
  measurementPoints = [],
  givenParams,
  params,
  unit = 'cm',
  accentColor,
  edgeWidth = 1.5,
  formulaFaceLabels = null,
  volumeUnitCubeProgress = null,
  showCubeDiagonals = false,
  showCubeHeights = false,
}: GeometryMeshProps) {
  const { vertices, edges, faces, specialPoints, spec } = model
  const effectiveParams: Record<string, number | undefined> = params ?? (spec.params as Record<string, number | undefined>)

  const isFlat2DCircle = spec.shape === 'circle' || spec.shape === 'sector'

  const isCurved =
    spec.shape === 'cylinder' ||
    spec.shape === 'cone' ||
    spec.shape === 'sphere' ||
    spec.shape === 'hyperboloid' ||
    spec.shape === 'paraboloid'

  const isCuboid = spec.shape === 'cube' || spec.shape === 'rectangular_prism'
  const isStandingPrism = spec.shape === 'triangular_prism' || spec.shape === 'quadrilateral_prism'
  const isUnfolding = (isCuboid || isStandingPrism) && (unfoldMode !== 'closed' || unfoldProgress > 0.001)
  const unfoldedAmount = easeInOutCubic(unfoldProgress)
  // Allow volume cubes even when unfold state is lingering — volume mode should override
  const hasVolumeProgress = volumeUnitCubeProgress !== null && volumeUnitCubeProgress > 0
  const showingVolumeCubes = !is2D && isCuboid && hasVolumeProgress

  // Change the canvas cursor when in measurement mode so the user knows
  // click targets are being collected for distance / angle calculations.
  const setCursor = useCallback(
    (cursor: string) => {
      if (typeof document !== 'undefined') {
        const canvas = document.querySelector('canvas')
        if (canvas) canvas.style.cursor = cursor
      }
    },
    []
  )

  const handlePointerEnter = useCallback(() => {
    if (measurementMode === 'distance' || measurementMode === 'angle') {
      setCursor('crosshair')
    }
  }, [measurementMode, setCursor])

  const handlePointerLeave = useCallback(() => {
    if (measurementMode === 'distance' || measurementMode === 'angle') {
      setCursor('auto')
    }
  }, [measurementMode, setCursor])

  // Compute (possibly unfolded) vertex positions, including per-face stable arrays for FaceMesh
  const computedPositions = useMemo(() => {
    const result: Record<string, Record<string, THREE.Vector3>> = {}

    for (const face of faces) {
      result[face.id] = {}
      for (const vId of face.vertices) {
        const vertex = vertices[vId]
        if (!vertex) continue
        result[face.id]![vId] = isCuboid
          ? unfoldedVertexPosition(face, vertex, vertices, unfoldMode, unfoldProgress, unfoldNetId)
          : isStandingPrism
            ? unfoldedPrismVertexPosition(face, vertex, vertices, faces, unfoldMode, unfoldProgress)
            : toV3(vertex.position)
      }
    }

    return result
  }, [faces, vertices, isCuboid, isStandingPrism, unfoldMode, unfoldNetId, unfoldProgress])

  // Stable per-face position arrays — computed once per computedPositions change,
  // not inline in map() which would create new references on every render.
  const facePositionArrays = useMemo(() => {
    const result: Record<string, THREE.Vector3[]> = {}
    for (const face of faces) {
      result[face.id] = face.vertices
        .map((vId) => computedPositions[face.id]?.[vId])
        .filter((p): p is THREE.Vector3 => p !== undefined)
    }
    return result
  }, [faces, computedPositions])

  // Flat vertex positions (for vertices not part of any face, use raw position)
  const flatVertexPositions = useMemo(() => {
    const result: Record<string, THREE.Vector3> = {}
    for (const [id, v] of Object.entries(vertices)) {
      // Use position from first face that contains this vertex, else raw
      let found = false
      for (const face of faces) {
        if (face.vertices.includes(id) && computedPositions[face.id]?.[id]) {
          result[id] = computedPositions[face.id]![id]!
          found = true
          break
        }
      }
      if (!found) {
        result[id] = new THREE.Vector3(
          THREE.MathUtils.lerp(v.position.x, v.position.x, unfoldProgress),
          THREE.MathUtils.lerp(v.position.y, 0, unfoldProgress),
          THREE.MathUtils.lerp(v.position.z, v.position.z, unfoldProgress)
        )
      }
    }
    return result
  }, [vertices, faces, computedPositions, unfoldProgress])

  const dimensionFrame = useMemo(() => {
    const points = Object.values(flatVertexPositions)
    if (points.length === 0) return { center: new THREE.Vector3(), offset: 0.16 }
    const box = new THREE.Box3().setFromPoints(points)
    const center = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    return { center, offset: Math.max(size.x, size.y, size.z, 1) * 0.14 }
  }, [flatVertexPositions])

  const unfoldedVertexItems = useMemo(() => {
    if (!isUnfolding || !showLabels) return []

    const items: Array<{ key: string; vertexId: string; position: THREE.Vector3 }> = []
    const seen = new Set<string>()
    const coordKey = (value: number) => Math.round(value * 10000) / 10000

    for (const face of faces) {
      if (stepVisibility && !stepVisibility.faces.includes(face.id)) continue
      const isCap = face.type === 'base' || face.type === 'top'
      const faceOpacity = unfoldMode === 'strip' && isCap ? 1 - unfoldedAmount : 1
      if (faceOpacity <= 0.15) continue

      for (const vertexId of face.vertices) {
        if (stepVisibility && !stepVisibility.vertices.includes(vertexId)) continue
        const vertex = vertices[vertexId]
        const position = computedPositions[face.id]?.[vertexId]
        if (!vertex?.label || !position) continue

        const key = [
          vertexId,
          coordKey(position.x),
          coordKey(position.y),
          coordKey(position.z),
        ].join(':')
        if (seen.has(key)) continue
        seen.add(key)
        items.push({ key, vertexId, position })
      }
    }

    return items
  }, [
    isUnfolding,
    showLabels,
    faces,
    stepVisibility,
    unfoldMode,
    unfoldedAmount,
    vertices,
    computedPositions,
  ])

  const unfoldedDimensionLabels = useMemo(() => {
    if (!isUnfolding || spec.shape !== 'rectangular_prism') return []

    const items: Array<{ key: string; label: 'a' | 'b' | 'c'; position: THREE.Vector3 }> = []
    const seen = new Set<string>()
    const coordinateKey = (position: THREE.Vector3) => [
      Math.round(position.x * 10000) / 10000,
      Math.round(position.y * 10000) / 10000,
      Math.round(position.z * 10000) / 10000,
    ].join(',')

    for (const edge of edges) {
      const fromVertex = vertices[edge.from]
      const toVertex = vertices[edge.to]
      if (!fromVertex || !toVertex) continue
      const label = cuboidEdgeDimensionLabel(fromVertex, toVertex)
      if (!label) continue

      const face = faces.find((candidate) => (
        candidate.vertices.includes(edge.from) && candidate.vertices.includes(edge.to)
        && !(unfoldMode === 'strip' && (candidate.type === 'base' || candidate.type === 'top') && 1 - unfoldedAmount <= 0.15)
        && (!stepVisibility || stepVisibility.faces.includes(candidate.id))
      ))
      if (!face) continue
      const fromPosition = computedPositions[face.id]?.[edge.from]
      const toPosition = computedPositions[face.id]?.[edge.to]
      if (!fromPosition || !toPosition) continue

      const endpointKeys = [coordinateKey(fromPosition), coordinateKey(toPosition)].sort()
      const key = endpointKeys.join('|')
      if (seen.has(key)) continue
      seen.add(key)
      items.push({
        key,
        label,
        position: new THREE.Vector3().addVectors(fromPosition, toPosition).multiplyScalar(0.5),
      })
    }

    return items
  }, [
    computedPositions,
    edges,
    faces,
    isUnfolding,
    unfoldMode,
    unfoldedAmount,
    spec.shape,
    stepVisibility,
    vertices,
  ])

  // Adaptive node radius — scales with bounding box so nodes look right at any shape size.
  const nodeRadius = useMemo(() => {
    const verts = Object.values(vertices)
    if (verts.length === 0) return 0.08
    let minX = Infinity, minY = Infinity, minZ = Infinity
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity
    for (const v of verts) {
      minX = Math.min(minX, v.position.x); maxX = Math.max(maxX, v.position.x)
      minY = Math.min(minY, v.position.y); maxY = Math.max(maxY, v.position.y)
      minZ = Math.min(minZ, v.position.z); maxZ = Math.max(maxZ, v.position.z)
    }
    const diagonal = Math.sqrt((maxX - minX) ** 2 + (maxY - minY) ** 2 + (maxZ - minZ) ** 2)
    return Math.max(0.04, Math.min(0.10, diagonal * 0.025))
  }, [vertices])

  // Render flat circle / sector shapes
  if (isFlat2DCircle) {
    return (
      <group onPointerEnter={handlePointerEnter} onPointerLeave={handlePointerLeave}>
        <FlatCircleShape
          model={model}
          selected={selectedObjectId === 'circle'}
          onObjectSelect={onObjectSelect}
        />
        {/* Center vertex label */}
        {Object.entries(vertices).map(([id, v]) => (
          <group key={id}>
            <VertexSphere
              vertexId={id}
              position={toV3(v.position)}
              selected={selectedObjectId === id}
              onObjectSelect={onObjectSelect}
              isStepHighlight={stepHighlight?.vertices.includes(id) ?? false}
              isMeasureSelected={measurementPoints.includes(id)}
              radius={nodeRadius}
            />
            {showLabels && (
              <ObjectLabel id={id} position={v.position} selected={selectedObjectId === id} />
            )}
          </group>
        ))}
        {/* Sector radius edges with dimension labels */}
        {edges.map((edge) => {
          const fromV = vertices[edge.from]
          const toV_  = vertices[edge.to]
          if (!fromV || !toV_) return null
          const fromPos = toV3(fromV.position)
          const toPos = toV3(toV_.position)
          const showDim = showDimensions && edge.paramKey
            && (givenParams === undefined || givenParams.includes(edge.paramKey))
            && effectiveParams[edge.paramKey] !== undefined
          const mid = showDim ? new THREE.Vector3().addVectors(fromPos, toPos).multiplyScalar(0.5) : null
          const dimensionLabel = dimensionValues && edge.paramKey && effectiveParams[edge.paramKey] !== undefined
            ? `${effectiveParams[edge.paramKey]} ${unit}`
            : edge.paramKey
          return (
            <group key={edge.id}>
              <Line
                points={[fromPos, toPos]}
                color={accentColor ?? '#22d3ee'}
                lineWidth={edgeWidth}
              />
              {showDim && mid && dimensionValues ? (
                <DimensionGuide
                  from={fromPos}
                  to={toPos}
                  offset={dimensionOffsetForEdge(fromPos, toPos, dimensionFrame.center, dimensionFrame.offset)}
                  label={dimensionLabel ?? ''}
                />
              ) : showDim && mid && (
                <Html zIndexRange={[10, 0]} position={[mid.x, mid.y + 0.3, mid.z]} center>
                  <span style={{
                    color: '#fbbf24',
                    fontSize: '18px',
                    fontFamily: 'ui-monospace, monospace',
                    fontWeight: 'bold',
                    background: 'rgba(0,0,0,0.65)',
                    padding: '1px 5px',
                    borderRadius: '4px',
                    userSelect: 'none',
                    pointerEvents: 'none',
                    whiteSpace: 'nowrap',
                    textShadow: '0 1px 3px #000',
                  }}>
                    {dimensionLabel}
                  </span>
                </Html>
              )}
            </group>
          )
        })}
        {/* Circle radius label (full circle — no radius edge) */}
        {edges.length === 0 && spec.params.r && (
          <Html zIndexRange={[10, 0]} position={[spec.params.r / 2, 0.3, 0]} center>
            <span style={{
              color: '#fbbf24',
              fontSize: '18px',
              fontFamily: 'ui-monospace, monospace',
              fontWeight: 'bold',
              background: 'rgba(0,0,0,0.65)',
              padding: '1px 5px',
              borderRadius: '4px',
              userSelect: 'none',
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              textShadow: '0 1px 3px #000',
            }}>
              r
            </span>
          </Html>
        )}
      </group>
    )
  }

  // Render curved shapes differently
  if (isCurved) {
    const hideCurvedReferences = (spec.shape === 'cylinder' || spec.shape === 'cone')
      && unfoldMode !== 'closed'
      && unfoldProgress >= 0.5
    return (
      // Provider must wrap this early-return branch too — sub-components read accentColor via context
      <AccentColorContext.Provider value={accentColor}>
      <group onPointerEnter={handlePointerEnter} onPointerLeave={handlePointerLeave}>
        {spec.shape === 'cylinder' && (
          <CylinderShape
            model={model}
            selectedObjectId={selectedObjectId}
            hoveredObjectId={hoveredObjectId}
            onObjectSelect={onObjectSelect}
            onObjectHover={onObjectHover}
            stepHighlightFaces={stepHighlight?.faces ?? []}
            depthMask={hiddenEdges || is2D}
            adaptiveEdges={hiddenEdges && !is2D}
            showFaces={showFaces || is2D}
            unit={unit}
            unfoldMode={unfoldMode}
            unfoldProgress={unfoldProgress}
          />
        )}
        {spec.shape === 'cone' && (
          <ConeShape
            model={model}
            selectedObjectId={selectedObjectId}
            hoveredObjectId={hoveredObjectId}
            onObjectSelect={onObjectSelect}
            onObjectHover={onObjectHover}
            stepHighlightFaces={stepHighlight?.faces ?? []}
            depthMask={hiddenEdges || is2D}
            adaptiveEdges={hiddenEdges && !is2D}
            showFaces={showFaces || is2D}
            unit={unit}
            unfoldMode={unfoldMode}
            unfoldProgress={unfoldProgress}
          />
        )}
        {spec.shape === 'sphere' && (showFaces || is2D) && (
          <SphereShape
            model={model}
            selected={selectedObjectId === 'sphere'}
            hovered={hoveredObjectId === 'sphere'}
            onObjectSelect={onObjectSelect}
            onObjectHover={onObjectHover}
            stepHighlightFaces={stepHighlight?.faces ?? []}
            is2D={is2D}
            unit={unit}
          />
        )}

        {/* Water fill — shows experiment fill level on top of the shape */}
        <WaterFill3D model={model} waterLevel={waterLevel} />

        {/* Vertices for curved shapes (apex, center, etc.) */}
        {!hideCurvedReferences && Object.entries(vertices).map(([id, v]) => {
          if (stepVisibility && !stepVisibility.vertices.includes(id)) return null
          if (!v.label) return null // skip virtual reference vertices (e.g. radius anchor)
          return (
            <group key={id}>
              <VertexSphere
                vertexId={id}
                position={toV3(v.position)}
                selected={selectedObjectId === id}
                hovered={hoveredObjectId === id}
                onObjectSelect={onObjectSelect}
                onObjectHover={onObjectHover}
                isStepHighlight={stepHighlight?.vertices.includes(id) ?? false}
                isMeasureSelected={measurementPoints.includes(id)}
                radius={nodeRadius}
              />
              {showLabels && (
                <ObjectLabel
                  id={id}
                  position={v.position}
                  selected={selectedObjectId === id}
                />
              )}
            </group>
          )
        })}

        {spec.shape === 'cylinder' && !hideCurvedReferences && (!stepVisibility || stepVisibility.faces.includes('top')) && vertices[spec.vertices[1] ?? 'O1'] && vertices.D && (
          hiddenEdges && !is2D ? <>
            <Line points={[toV3(vertices[spec.vertices[1] ?? 'O1']!.position), toV3(vertices.D.position)]} color={accentColor ?? '#22d3ee'} lineWidth={edgeWidth} dashed dashSize={0.1} gapSize={0.07} depthTest={false} renderOrder={0} />
            <Line points={[toV3(vertices[spec.vertices[1] ?? 'O1']!.position), toV3(vertices.D.position)]} color={accentColor ?? '#22d3ee'} lineWidth={edgeWidth} depthTest renderOrder={1} />
          </> : <Line points={[toV3(vertices[spec.vertices[1] ?? 'O1']!.position), toV3(vertices.D.position)]} color={accentColor ?? '#22d3ee'} lineWidth={edgeWidth} depthTest={false} />
        )}
        {/* Edges */}
        {!hideCurvedReferences && edges.map((edge) => {
          if (stepVisibility && !stepVisibility.edges.includes(edge.id)) return null
          const fromV = vertices[edge.from]
          const toV = vertices[edge.to]
          if (!fromV || !toV) return null
          const isSelected = selectedObjectId === edge.id
          const isHovered = hoveredObjectId === edge.id
          const isEdgeStepHighlight = stepHighlight?.edges.includes(edge.id) ?? false
          const fromPos = toV3(fromV.position)
          const toPos = toV3(toV.position)
          const firstDimensionEdge = !dimensionValues || edges.find((item) => item.paramKey === edge.paramKey)?.id === edge.id
          const showDimension = showDimensions && edge.paramKey
            && (spec.shape !== 'sphere' || is2D || dimensionValues)
            && firstDimensionEdge
            && (givenParams === undefined || givenParams.includes(edge.paramKey))
            && effectiveParams[edge.paramKey] !== undefined
          const dimensionLabel = (spec.shape === 'cylinder' || spec.shape === 'cone' || spec.shape === 'sphere') && edge.paramKey === 'r'
            ? 'R'
            : edge.paramKey
          const displayDimensionLabel = dimensionValues && edge.paramKey && effectiveParams[edge.paramKey] !== undefined
            ? `${dimensionLabel} = ${effectiveParams[edge.paramKey]} ${unit}`
            : dimensionLabel
          const midPos = new THREE.Vector3().addVectors(fromPos, toPos).multiplyScalar(0.5)
          const dimensionOffsetY = spec.shape === 'sphere' ? 0.34 : 0.1
          const isRadius = edge.type === 'radius'
          const isHiddenReference = (spec.shape === 'cylinder' || spec.shape === 'cone') && edge.type === 'axis'
            || spec.shape === 'sphere' && edge.type === 'special' && edge.from === 'A' && edge.to === 'B'
          const isCylinderTopRadius = spec.shape === 'cylinder' && isRadius && edge.from === (spec.vertices[1] ?? 'O1')
          return (
            <group key={edge.id} onClick={(event) => { event.stopPropagation(); onObjectSelect(edge.id, 'edge') }} onPointerOver={(event) => { event.stopPropagation(); onObjectHover?.(edge.id) }} onPointerOut={(event) => { event.stopPropagation(); onObjectHover?.(null) }}>
              {isHiddenReference ? (
                <Line
                  points={[fromPos, toPos]}
                  color={isSelected ? SELECTED_COLOR : isHovered ? HOVER_COLOR : isEdgeStepHighlight ? '#fb923c' : accentColor ?? '#22d3ee'}
                  lineWidth={isSelected ? edgeWidth * 2 : isHovered ? edgeWidth * 1.5 : isEdgeStepHighlight ? edgeWidth * 2 : edgeWidth}
                  dashed
                  dashSize={0.1}
                  gapSize={0.07}
                  depthTest={false}
                />
              ) : isRadius && (spec.shape === 'cylinder' || spec.shape === 'cone') && hiddenEdges && !is2D ? (
                <>
                  <Line points={[fromPos, toPos]} color={isCylinderTopRadius ? accentColor ?? '#22d3ee' : '#fbbf24'} lineWidth={edgeWidth} dashed dashSize={0.1} gapSize={0.07} depthTest={false} renderOrder={0} />
                  <Line points={[fromPos, toPos]} color={isCylinderTopRadius ? accentColor ?? '#22d3ee' : '#fbbf24'} lineWidth={edgeWidth} depthTest renderOrder={1} />
                </>
              ) : isRadius ? (
                // Radius reference line: subtle dashed — hidden in 2D (replaced by explicit top-circle radius line)
                (!is2D || isCylinderTopRadius) && <Line
                  points={[fromPos, toPos]}
                  color={isSelected ? SELECTED_COLOR : isHovered ? HOVER_COLOR : isCylinderTopRadius ? accentColor ?? '#22d3ee' : '#fbbf24'}
                  lineWidth={isSelected ? 3 : isHovered ? 2 : isCylinderTopRadius ? edgeWidth : 1}
                  dashed={!isCylinderTopRadius}
                  dashSize={0.12}
                  gapSize={0.08}
                />
              ) : (hiddenEdges || is2D) ? (
                <>
                  {/* Pass 1: dashed, depthTest off → renders behind faces too (nét khuất) */}
                  <Line
                    points={[fromPos, toPos]}
                    color={isSelected ? SELECTED_COLOR : isHovered ? HOVER_COLOR : accentColor ?? '#22d3ee'}
                    lineWidth={isSelected ? edgeWidth * 2 : isHovered ? edgeWidth * 1.5 : edgeWidth}
                    dashed
                    dashSize={0.1}
                    gapSize={0.07}
                    depthTest={false}
                    renderOrder={0}
                  />
                  {/* Pass 2: solid, depthTest on → overwrites pass1 for visible portions */}
                  <Line
                    points={[fromPos, toPos]}
                    color={isSelected ? SELECTED_COLOR : isHovered ? HOVER_COLOR : isEdgeStepHighlight ? '#fb923c' : accentColor ?? '#22d3ee'}
                    lineWidth={isSelected ? edgeWidth * 2 : isHovered ? edgeWidth * 1.5 : isEdgeStepHighlight ? edgeWidth * 2 : edgeWidth}
                    depthTest={true}
                    renderOrder={1}
                  />
                </>
              ) : (
                <Line
                  points={[fromPos, toPos]}
                  color={isSelected ? SELECTED_COLOR : isHovered ? HOVER_COLOR : isEdgeStepHighlight ? '#fb923c' : accentColor ?? '#22d3ee'}
                  lineWidth={isSelected ? edgeWidth * 2 : isHovered ? edgeWidth * 1.5 : isEdgeStepHighlight ? edgeWidth * 2 : edgeWidth}
                  depthTest={!is2D}
                />
              )}
              {showDimension && !(isRadius && is2D) && dimensionValues ? (
                <DimensionGuide
                  from={fromPos}
                  to={toPos}
                  offset={dimensionOffsetForEdge(fromPos, toPos, dimensionFrame.center, dimensionFrame.offset)}
                  label={displayDimensionLabel ?? ''}
                />
              ) : showDimension && !(isRadius && is2D) && (
                <Html zIndexRange={[10, 0]} position={[midPos.x, midPos.y + dimensionOffsetY, midPos.z]} center>
                  <span style={{
                    color: '#fbbf24',
                    fontSize: '18px',
                    fontFamily: 'ui-monospace, monospace',
                    fontWeight: 'bold',
                    background: 'rgba(0,0,0,0.65)',
                    padding: '1px 5px',
                    borderRadius: '4px',
                    userSelect: 'none',
                    pointerEvents: 'none',
                    whiteSpace: 'nowrap',
                    textShadow: '0 1px 3px #000',
                  }}>
                    {displayDimensionLabel}
                  </span>
                </Html>
              )}
            </group>
          )
        })}

        {/* Special points */}
        {!hideCurvedReferences && specialPoints.filter((sp) => !vertices[sp.id]?.label).map((sp) => {
          if (stepVisibility && !stepVisibility.vertices.includes(sp.id)) return null
          return (
            <group key={sp.id}>
              <VertexSphere
                vertexId={sp.id}
                position={toV3(sp.position)}
                selected={selectedObjectId === sp.id}
                hovered={hoveredObjectId === sp.id}
                onObjectSelect={onObjectSelect}
                onObjectHover={onObjectHover}
                isStepHighlight={stepHighlight?.vertices.includes(sp.id) ?? false}
                isMeasureSelected={measurementPoints.includes(sp.id)}
                radius={nodeRadius * 0.6}
              />
              {showLabels && (
                <ObjectLabel
                  id={sp.id}
                  position={sp.position}
                  selected={selectedObjectId === sp.id}
                />
              )}
            </group>
          )
        })}
      </group>
      </AccentColorContext.Provider>
    )
  }

  // ---------------------------------------------------------------------------
  // Polyhedral shapes
  // ---------------------------------------------------------------------------

  return (
    <AccentColorContext.Provider value={accentColor}>
    <group onPointerEnter={handlePointerEnter} onPointerLeave={handlePointerLeave}>
      {/* Faces — hide solid faces when showing volume cubes so the counting blocks stay visible. */}
      {((showFaces || hiddenEdges || is2D || isUnfolding) && !showingVolumeCubes) && faces.map((face) => {
        if (stepVisibility && !stepVisibility.faces.includes(face.id)) return null
        const facePositions = facePositionArrays[face.id] ?? []
        const isCap = face.type === 'base' || face.type === 'top'
        const faceOpacity = unfoldMode === 'strip' && isCap ? 1 - unfoldedAmount : 1
        return (
          <group key={face.id}>
            <FaceMesh
              faceId={face.id}
              positions={facePositions}
              selected={selectedObjectId === face.id}
              hovered={hoveredObjectId === face.id}
              onObjectSelect={onObjectSelect}
              onObjectHover={onObjectHover}
              isStepHighlight={stepHighlight?.faces.includes(face.id) ?? false}
              depthMask={!isUnfolding && (hiddenEdges || is2D)}
              visibleFace={showFaces || isUnfolding}
              opacity={faceOpacity}
              showOutline={isUnfolding}
            />
            {isUnfolding && formulaFaceLabels && unfoldedAmount > 0.85 && faceOpacity > 0.15 && (
              (() => {
                const label = faceFormulaNumber(face, vertices, formulaFaceLabels)
                return label ? <FaceFormulaLabel label={label} positions={facePositions} /> : null
              })()
            )}
            {!isUnfolding && is2D && face.type === 'base' && <BaseHatching positions={facePositions} />}
          </group>
        )
      })}

      {unfoldedDimensionLabels.map(({ key, label, position }) => (
        <Html
          key={`dimension-${key}`}
          position={[position.x, position.y, position.z + 0.08]}
          center
          zIndexRange={[910, 100]}
        >
          <span className="geometry-net-label" aria-hidden="true">{label}</span>
        </Html>
      ))}

      {isUnfolding && unfoldedVertexItems.map(({ key, vertexId, position }) => {
        const labelPosition = { x: position.x, y: position.y, z: position.z }
        return (
          <group key={key}>
            <VertexSphere
              vertexId={vertexId}
              position={position}
              selected={selectedObjectId === vertexId}
              hovered={hoveredObjectId === vertexId}
              onObjectSelect={onObjectSelect}
              onObjectHover={onObjectHover}
              isStepHighlight={false}
              isMeasureSelected={measurementPoints.includes(vertexId)}
              radius={nodeRadius * 0.7}
            />
            <ObjectLabel
              id={vertexId}
              position={labelPosition}
              selected={selectedObjectId === vertexId}
            />
          </group>
        )
      })}

      {/* Water fill — experiment mode fill level */}
      {!isUnfolding && <WaterFill3D model={model} waterLevel={waterLevel} />}

      {!is2D && isCuboid && volumeUnitCubeProgress !== null && volumeUnitCubeProgress > 0 && (
        <UnitCubeStack
          model={model}
          params={effectiveParams}
          progress={volumeUnitCubeProgress}
          unit={unit}
        />
      )}

      {!is2D && !isUnfolding && isStandingPrism && volumeUnitCubeProgress !== null && volumeUnitCubeProgress > 0 && (
        <PrismVolumeFill model={model} progress={volumeUnitCubeProgress} />
      )}

      {!is2D && !isUnfolding && isCuboid && showCubeDiagonals && (
        <group>
          {([
            ['A', 'C1'],
            ['B', 'D1'],
            ['C', 'A1'],
            ['D', 'B1'],
          ] as const).map(([from, to]) => {
            const fromVertex = vertices[from]
            const toVertex = vertices[to]
            if (!fromVertex || !toVertex) return null
            const points = [toV3(fromVertex.position), toV3(toVertex.position)] as [THREE.Vector3, THREE.Vector3]
            const length = points[0].distanceTo(points[1])
            const diagonalId = `${from}${to}`
            const isSelected = selectedObjectId === diagonalId
            const isHovered = hoveredObjectId === diagonalId
            return (
              <group
                key={diagonalId}
                onClick={(event) => { event.stopPropagation(); onObjectSelect(diagonalId, 'edge') }}
                onPointerOver={(event) => { event.stopPropagation(); onObjectHover?.(diagonalId) }}
                onPointerOut={(event) => { event.stopPropagation(); onObjectHover?.(null) }}
              >
                <Line
                  points={points}
                  color={isSelected ? SELECTED_COLOR : isHovered ? HOVER_COLOR : '#d97706'}
                  lineWidth={isSelected ? 3.2 : isHovered ? 2.3 : 1.4}
                  dashed
                  depthTest={false}
                  depthWrite={false}
                  renderOrder={4}
                  dashSize={length / 36}
                  gapSize={length / 54}
                  transparent
                  opacity={isSelected ? 1 : 0.8}
                />
              </group>
            )
          })}
        </group>
      )}

      {!is2D && !isUnfolding && isCuboid && showCubeHeights && (
        <group>
          {([
            ['A', 'A1'],
            ['B', 'B1'],
            ['C', 'C1'],
            ['D', 'D1'],
          ] as const).map(([from, to], index) => {
            const fromVertex = vertices[from]
            const toVertex = vertices[to]
            if (!fromVertex || !toVertex) return null
            const fromPosition = toV3(fromVertex.position)
            const toPosition = toV3(toVertex.position)
            const midpoint = new THREE.Vector3().addVectors(fromPosition, toPosition).multiplyScalar(0.5)
            return (
              <group key={`height-${from}-${to}`}>
                <Line
                  points={[fromPosition, toPosition]}
                  color="#0f9f74"
                  lineWidth={2.7}
                  dashed
                  dashSize={0.1}
                  gapSize={0.055}
                  depthTest={false}
                  transparent
                  opacity={0.95}
                  renderOrder={4}
                />
                {index === 0 && (
                  <Html zIndexRange={[12, 0]} position={[midpoint.x - 0.12, midpoint.y, midpoint.z]} center>
                    <span className="cube-height-label">{spec.shape === 'rectangular_prism' ? 'chiều cao = c' : 'đường cao = a'}</span>
                  </Html>
                )}
              </group>
            )
          })}
        </group>
      )}

      {/* Edges */}
      {!isUnfolding && edges.map((edge) => {
        if (stepVisibility && !stepVisibility.edges.includes(edge.id)) return null
        const fromPos = flatVertexPositions[edge.from]
        const toPos = flatVertexPositions[edge.to]
        if (!fromPos || !toPos) return null

        const isSelected = selectedObjectId === edge.id
        const isHovered = hoveredObjectId === edge.id
        const isEdgeStepHighlight = stepHighlight?.edges.includes(edge.id) ?? false
        const isRadius = edge.type === 'radius'
        // SO is the educational altitude for both pyramid variants. Keep it
        // visually distinct from solid structural edges in every view.
        const isPyramidHeight = (spec.shape === 'triangular_pyramid' || spec.shape === 'square_pyramid') && edge.id === 'SO'
        const showDimension = showDimensions && edge.paramKey
          && (givenParams === undefined || givenParams.includes(edge.paramKey))
          && effectiveParams[edge.paramKey] !== undefined
        const midPos = showDimension
          ? new THREE.Vector3().addVectors(fromPos, toPos).multiplyScalar(0.5)
          : null
        const dimensionLabel = dimensionValues && edge.paramKey && effectiveParams[edge.paramKey] !== undefined
          ? `${effectiveParams[edge.paramKey]} ${unit}`
          : edge.paramKey
        const dimensionOverlapsSpecialPoint = specialPoints.some((point) => point.onEdge === edge.id)
        return (
          <group
            key={edge.id}
            onClick={(e) => {
              e.stopPropagation()
              onObjectSelect(edge.id, 'edge')
            }}
            onPointerOver={(e) => { e.stopPropagation(); onObjectHover?.(edge.id) }}
            onPointerOut={(e) => { e.stopPropagation(); onObjectHover?.(null) }}
          >
            <Line
              points={[fromPos, toPos]}
              color="#ffffff"
              lineWidth={Math.max(10, edgeWidth * 6)}
              transparent
              opacity={0}
              depthTest={false}
              renderOrder={3}
            />
            {isPyramidHeight ? (
              <Line
                points={[fromPos, toPos]}
                color={isSelected ? SELECTED_COLOR : isHovered ? HOVER_COLOR : accentColor ?? '#22d3ee'}
                lineWidth={isSelected ? 3 : isHovered ? 2.4 : Math.max(1.6, edgeWidth)}
                dashed
                dashSize={0.12}
                gapSize={0.08}
                depthTest={false}
                renderOrder={2}
              />
            ) : isRadius ? (
              <Line
                points={[fromPos, toPos]}
                color={isSelected ? SELECTED_COLOR : isHovered ? HOVER_COLOR : '#fbbf24'}
                lineWidth={isSelected ? 3 : isHovered ? 2 : 1}
                dashed
                dashSize={0.12}
                gapSize={0.08}
              />
            ) : (hiddenEdges || is2D) ? (
              <>
                {/* Pass 1: dashed, depthTest off → renders behind faces too (nét khuất) */}
                <Line
                  points={[fromPos, toPos]}
                  color={accentColor ?? '#22d3ee'}
                  lineWidth={edgeWidth}
                  dashed
                  dashSize={0.1}
                  gapSize={0.07}
                  depthTest={false}
                  renderOrder={0}
                />
                {/* Pass 2: solid, depthTest on → overwrites pass1 for visible portions */}
                <Line
                  points={[fromPos, toPos]}
                  color={isEdgeStepHighlight ? '#fb923c' : accentColor ?? '#22d3ee'}
                  lineWidth={isEdgeStepHighlight ? edgeWidth * 2 : edgeWidth}
                  depthTest={true}
                  renderOrder={1}
                />
              </>
            ) : (
              <Line
                points={[fromPos, toPos]}
                color={isSelected ? SELECTED_COLOR : isHovered ? HOVER_COLOR : isEdgeStepHighlight ? '#fb923c' : accentColor ?? '#22d3ee'}
                lineWidth={isSelected ? edgeWidth * 3.2 : isHovered ? edgeWidth * 2.15 : isEdgeStepHighlight ? edgeWidth * 2 : edgeWidth}
              />
            )}
            {showDimension && midPos && dimensionValues ? (
              <DimensionGuide
                from={fromPos}
                to={toPos}
                offset={dimensionOffsetForEdge(fromPos, toPos, dimensionFrame.center, dimensionFrame.offset)}
                label={dimensionLabel ?? ''}
                showArrows={!isPyramidHeight}
                showLine={!isPyramidHeight}
              />
            ) : showDimension && midPos && (
              <Html
                zIndexRange={[10, 0]}
                position={[midPos.x, midPos.y + (dimensionOverlapsSpecialPoint ? -0.2 : 0.2), midPos.z]}
                center
              >
                <span style={{
                  color: '#fbbf24',
                  fontSize: '18px',
                  fontFamily: 'ui-monospace, monospace',
                  fontWeight: 'bold',
                  background: 'rgba(0,0,0,0.65)',
                  padding: '1px 5px',
                  borderRadius: '4px',
                  userSelect: 'none',
                  pointerEvents: 'none',
                  whiteSpace: 'nowrap',
                  textShadow: '0 1px 3px #000',
                }}>
                    {dimensionLabel}
                </span>
              </Html>
            )}
          </group>
        )
      })}

      {/* Vertices */}
      {!isUnfolding && Object.entries(vertices).map(([id, v]) => {
        if (stepVisibility && !stepVisibility.vertices.includes(id)) return null
        if (!v.label) return null // skip virtual reference points (e.g. height foot O)
        const pos = flatVertexPositions[id] ?? toV3(v.position)
        const labelPos = { x: pos.x, y: pos.y, z: pos.z }
        return (
          <group key={id}>
            <VertexSphere
              vertexId={id}
              position={pos}
              selected={selectedObjectId === id}
              hovered={hoveredObjectId === id}
              onObjectSelect={onObjectSelect}
              onObjectHover={onObjectHover}
              isStepHighlight={stepHighlight?.vertices.includes(id) ?? false}
              isMeasureSelected={measurementPoints.includes(id)}
              radius={nodeRadius}
            />
            {showLabels && (
              <ObjectLabel
                id={id}
                position={labelPos}
                selected={selectedObjectId === id}
              />
            )}
          </group>
        )
      })}

      {/* Special points */}
      {!isUnfolding && specialPoints.map((sp) => {
        if (stepVisibility && !stepVisibility.vertices.includes(sp.id)) return null
        const pos = toV3(sp.position)
        return (
          <group key={sp.id}>
            <VertexSphere
              vertexId={sp.id}
              position={pos}
              selected={selectedObjectId === sp.id}
              hovered={hoveredObjectId === sp.id}
              onObjectSelect={onObjectSelect}
              onObjectHover={onObjectHover}
              isStepHighlight={stepHighlight?.vertices.includes(sp.id) ?? false}
              isMeasureSelected={measurementPoints.includes(sp.id)}
              radius={nodeRadius * 0.6}
            />
            {showLabels && (
              <ObjectLabel
                id={sp.id}
                position={sp.position}
                selected={selectedObjectId === sp.id}
                compact
              />
            )}
          </group>
        )
      })}
    </group>
    </AccentColorContext.Provider>
  )
}
