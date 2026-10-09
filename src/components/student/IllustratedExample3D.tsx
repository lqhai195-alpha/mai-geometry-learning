'use client'

import { Component, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Canvas } from '@react-three/fiber'
import { Line, OrbitControls, useTexture } from '@react-three/drei'
import { BufferGeometry, DoubleSide, Float32BufferAttribute, IcosahedronGeometry, SRGBColorSpace, Vector3 } from 'three'
import type { GuidedExample } from '@/modules/curriculum/domain/lesson'
import { ExampleDimension } from './ExampleDimension'

type Point3 = [number, number, number]

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

function Panel({ corners, color, opacity = 1 }: { corners: [Point3, Point3, Point3, Point3]; color: string; opacity?: number }) {
  const geometry = useMemo(() => {
    const result = new BufferGeometry()
    result.setAttribute('position', new Float32BufferAttribute(corners.flat(), 3))
    result.setIndex([0, 1, 2, 0, 2, 3])
    result.computeVertexNormals()
    return result
  }, [corners])
  return <mesh geometry={geometry}>
    <meshStandardMaterial color={color} roughness={.83} side={DoubleSide} transparent={opacity < 1} opacity={opacity} />
  </mesh>
}

function FabricBin() {
  const size = 2.5
  const wall = .065
  const material = <meshStandardMaterial color="#86718c" roughness={.96} side={DoubleSide} />
  return <>
    <mesh position={[0, -size / 2 + wall / 2, 0]}><boxGeometry args={[size, wall, size]} />{material}</mesh>
    <mesh position={[0, 0, -size / 2 + wall / 2]}><boxGeometry args={[size, size, wall]} />{material}</mesh>
    <mesh position={[0, 0, size / 2 - wall / 2]}><boxGeometry args={[size, size, wall]} />{material}</mesh>
    <mesh position={[-size / 2 + wall / 2, 0, 0]}><boxGeometry args={[wall, size, size]} />{material}</mesh>
    <mesh position={[size / 2 - wall / 2, 0, 0]}><boxGeometry args={[wall, size, size]} />{material}</mesh>
    <mesh position={[0, size / 2 - .04, size / 2]}><boxGeometry args={[size + .025, .085, .09]} /><meshStandardMaterial color="#6b5b73" roughness={.9} /></mesh>
    <mesh position={[0, size / 2 - .04, -size / 2]}><boxGeometry args={[size + .025, .085, .09]} /><meshStandardMaterial color="#6b5b73" roughness={.9} /></mesh>
    <mesh position={[0, .2, size / 2 + .048]}><boxGeometry args={[.88, .28, .055]} /><meshStandardMaterial color="#76617d" roughness={.9} /></mesh>
    <mesh position={[0, .22, size / 2 + .08]}><boxGeometry args={[.57, .075, .025]} /><meshStandardMaterial color="#4a3b51" roughness={.9} /></mesh>
    <ExampleDimension from={[-1.35, -1.48, 1.36]} to={[1.35, -1.48, 1.36]} label="30 cm" />
  </>
}

function StorageBox() {
  const side = 2.45
  return <>
    <mesh castShadow receiveShadow><boxGeometry args={[side, side, side]} /><meshStandardMaterial color="#e2d1b4" roughness={.9} /></mesh>
    <mesh position={[0, side / 2 + .075, 0]} castShadow><boxGeometry args={[side + .13, .16, side + .13]} /><meshStandardMaterial color="#b98c60" roughness={.85} /></mesh>
    <mesh position={[0, .18, side / 2 + .025]}><boxGeometry args={[.86, .1, .06]} /><meshStandardMaterial color="#a77c54" roughness={.85} /></mesh>
    <Line points={[[-.42, .2, side / 2 + .065], [-.32, .08, side / 2 + .12], [0, .02, side / 2 + .13], [.32, .08, side / 2 + .12], [.42, .2, side / 2 + .065]]} color="#704c36" lineWidth={3} />
    <ExampleDimension from={[-1.28, -1.47, 1.34]} to={[1.28, -1.47, 1.34]} label="40 cm" />
    <ExampleDimension from={[1.51, -1.22, -1.48]} to={[1.51, 1.22, -1.48]} label="40 cm" />
    <ExampleDimension from={[1.5, -1.48, -1.22]} to={[1.5, -1.48, 1.22]} label="40 cm" />
  </>
}

function CalendarStand() {
  const left = -1.42
  const right = 1.42
  const halfBase = .4
  const top = Math.sqrt(2.2 ** 2 - halfBase ** 2)
  const front: [Point3, Point3, Point3, Point3] = [[left, 0, halfBase], [right, 0, halfBase], [right, top, 0], [left, top, 0]]
  const back: [Point3, Point3, Point3, Point3] = [[right, 0, -halfBase], [left, 0, -halfBase], [left, top, 0], [right, top, 0]]
  // Keep the page texture power-of-two so WebGL1 can generate mipmaps reliably.
  const page = useTexture('/question-bank/visual/triangular_prism/desk-calendar-page-3d.webp')
  useEffect(() => {
    page.colorSpace = SRGBColorSpace
    page.needsUpdate = true
  }, [page])
  const pageGeometry = useMemo(() => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(front.flat(), 3))
    geometry.setAttribute('uv', new Float32BufferAttribute([
      0, 0, 1, 0, 1, 1, 0, 1,
    ], 2))
    geometry.setIndex([0, 1, 2, 0, 2, 3])
    geometry.computeVertexNormals()
    return geometry
  }, [front])
  return <>
    <mesh geometry={pageGeometry}><meshStandardMaterial map={page} color="#ffffff" roughness={.83} side={DoubleSide} /></mesh>
    <Panel corners={back} color="#303236" />
    <mesh position={[0, .015, 0]}><boxGeometry args={[right - left, .03, halfBase * 2]} /><meshStandardMaterial color="#34383c" /></mesh>
    <Line points={[[left, 0, -halfBase], [left, top, 0], [left, 0, halfBase], [left, 0, -halfBase]]} color="#20282c" lineWidth={4} />
    <Line points={[[right, 0, -halfBase], [right, top, 0], [right, 0, halfBase], [right, 0, -halfBase]]} color="#20282c" lineWidth={4} />
    {Array.from({ length: 19 }, (_, index) => (
      <mesh key={index} position={[left + .13 + index * .145, top + .015, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[.078, .012, 6, 14]} />
        <meshStandardMaterial color="#9da3a7" metalness={.65} roughness={.34} />
      </mesh>
    ))}
    <ExampleDimension from={[left, -.19, halfBase + .17]} to={[right, -.19, halfBase + .17]} label="25 cm" />
    <ExampleDimension from={[right + .18, 0, halfBase]} to={[right + .18, top, 0]} label="20 cm" />
    <ExampleDimension from={[right + .2, -.14, -halfBase]} to={[right + .2, -.14, halfBase]} label="7 cm" />
  </>
}

function footballPanels(radius: number): { dark: BufferGeometry; light: BufferGeometry } {
  const source = new IcosahedronGeometry(1, 0)
  const positions = source.getAttribute('position')
  const unique = new Map<string, number>()
  const points: Vector3[] = []
  const faces: Array<[number, number, number]> = []
  const neighbors: Array<Set<number>> = []
  const vertexId = (index: number) => {
    const point = new Vector3().fromBufferAttribute(positions, index).normalize()
    const key = [point.x, point.y, point.z].map((value) => value.toFixed(4)).join(',')
    if (!unique.has(key)) {
      unique.set(key, points.length)
      points.push(point)
      neighbors.push(new Set())
    }
    return unique.get(key)!
  }
  for (let index = 0; index < positions.count; index += 3) {
    faces.push([vertexId(index), vertexId(index + 1), vertexId(index + 2)])
  }
  source.dispose()
  for (const [a, b, c] of faces) {
    neighbors[a]!.add(b).add(c)
    neighbors[b]!.add(a).add(c)
    neighbors[c]!.add(a).add(b)
  }

  const directedPoint = (a: number, b: number) => points[a]!.clone().multiplyScalar(2).add(points[b]!).normalize()
  const darkPositions: number[] = []
  const lightPositions: number[] = []
  const addPanel = (corners: Vector3[], target: number[]) => {
    const center = corners.reduce((sum, point) => sum.add(point), new Vector3()).normalize()
    const inset = corners.map((point) => center.clone().lerp(point, .982).normalize())
    const put = (a: Vector3, b: Vector3, c: Vector3) => {
      const normal = b.clone().sub(a).cross(c.clone().sub(a))
      const triangle = normal.dot(center) < 0 ? [a, c, b] : [a, b, c]
      for (const point of triangle) target.push(...point.clone().multiplyScalar(radius * 1.008).toArray())
    }
    for (let edge = 0; edge < inset.length; edge += 1) {
      const start = inset[edge]!
      const end = inset[(edge + 1) % inset.length]!
      const sample = (radial: number, along: number) => center.clone()
        .lerp(start.clone().lerp(end, along).normalize(), radial).normalize()
      for (let segment = 0; segment < 4; segment += 1) {
        const t0 = segment / 4
        const t1 = (segment + 1) / 4
        for (let ring = 0; ring < 4; ring += 1) {
          const inner = ring / 4
          const outer = (ring + 1) / 4
          const p00 = sample(inner, t0)
          const p01 = sample(inner, t1)
          const p10 = sample(outer, t0)
          const p11 = sample(outer, t1)
          put(p00, p10, p11)
          if (ring > 0) put(p00, p11, p01)
        }
      }
    }
  }
  points.forEach((point, index) => {
    const tangent = new Vector3(0, 1, 0).cross(point)
    if (tangent.lengthSq() < .01) tangent.set(1, 0, 0).cross(point)
    tangent.normalize()
    const bitangent = point.clone().cross(tangent)
    const corners = [...neighbors[index]!]
      .sort((a, b) => {
        const angle = (neighbor: number) => {
          const direction = directedPoint(index, neighbor)
          return Math.atan2(direction.dot(bitangent), direction.dot(tangent))
        }
        return angle(a) - angle(b)
      })
      .map((neighbor) => directedPoint(index, neighbor))
    addPanel(corners, darkPositions)
  })
  faces.forEach(([a, b, c]) => addPanel([
    directedPoint(a, b), directedPoint(b, a), directedPoint(b, c),
    directedPoint(c, b), directedPoint(c, a), directedPoint(a, c),
  ], lightPositions))
  const geometry = (vertices: number[]) => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
    geometry.computeVertexNormals()
    return geometry
  }
  return { dark: geometry(darkPositions), light: geometry(lightPositions) }
}

function Football() {
  const radius = 1.27
  const panels = useMemo(() => footballPanels(radius), [])
  return <>
    <mesh><sphereGeometry args={[radius, 48, 32]} /><meshStandardMaterial color="#343638" roughness={.9} /></mesh>
    <mesh geometry={panels.light}><meshStandardMaterial color="#f5f5f1" side={DoubleSide} roughness={.84} /></mesh>
    <mesh geometry={panels.dark}><meshStandardMaterial color="#191c1d" side={DoubleSide} roughness={.9} /></mesh>
    <ExampleDimension from={[-radius, -1.5, .05]} to={[radius, -1.5, .05]} label="22 cm" />
  </>
}

export function IllustratedExample3D({ example }: { example: GuidedExample }) {
  const [ready, setReady] = useState(false)
  const isCalendar = example.id === 'triangular-prism-example-calendar'
  const fallback = <div className="student-example-3d-fallback">
    {example.visualAsset && <img src={example.visualAsset} alt={`Hình minh họa cho ${example.title}`} />}
    <p>Thiết bị chưa mở được mô hình 3D.</p>
  </div>
  return <figure className="student-example-3d" aria-label={`Mô hình 3D của ${example.title}`}>
    <div className="student-example-3d-canvas">
      <SceneBoundary key={example.id} fallback={fallback}>
        <Canvas camera={{ position: isCalendar ? [4.1, 2.3, 5.2] : [4.2, 3.0, 5.2], fov: 39 }} onCreated={() => setReady(true)}>
          <color attach="background" args={['#edf7fc']} />
          <ambientLight intensity={1.5} />
          <directionalLight position={[5, 8, 4]} intensity={1.8} />
          <directionalLight position={[-5, 3, -4]} intensity={.65} />
          {example.id === 'cube-example-fabric-box' && <FabricBin />}
          {example.id === 'cube-example-storage-box' && <StorageBox />}
          {isCalendar && <Suspense fallback={null}><CalendarStand /></Suspense>}
          {example.id === 'sphere-example-football-22-volume' && <Football />}
          <OrbitControls enablePan={false} enableDamping minDistance={3.2} maxDistance={11} minPolarAngle={Math.PI * .02} maxPolarAngle={Math.PI * .98} />
        </Canvas>
        {!ready && <div className="student-example-3d-loading">Đang dựng mô hình 3D...</div>}
      </SceneBoundary>
    </div>
  </figure>
}
