'use client'

import { Component, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls, useTexture } from '@react-three/drei'
import { BufferGeometry, DoubleSide, Float32BufferAttribute, SRGBColorSpace } from 'three'
import type { GuidedExample } from '@/modules/curriculum/domain/lesson'
import { ExampleDimension } from './ExampleDimension'

class ExampleSceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() { return { failed: true } }

  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

function ResponsiveCamera() {
  const { camera, size } = useThree()
  useEffect(() => {
    camera.zoom = size.width < 600 ? .72 : 1
    camera.updateProjectionMatrix()
  }, [camera, size.width])
  return null
}

type TrayOutline = { width: number; depth: number; radius: number; y: number }

function roundedOutline({ width, depth, radius, y }: TrayOutline): [number, number, number][] {
  const corners: Array<[number, number, number]> = [
    [width / 2 - radius, depth / 2 - radius, 0],
    [-width / 2 + radius, depth / 2 - radius, Math.PI / 2],
    [-width / 2 + radius, -depth / 2 + radius, Math.PI],
    [width / 2 - radius, -depth / 2 + radius, Math.PI * 1.5],
  ]
  return corners.flatMap(([x, z, start]) => Array.from({ length: 9 }, (_, index) => {
    const angle = start + index * Math.PI / 16
    return [x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius] as [number, number, number]
  }))
}

function trayBand(outer: TrayOutline, inner: TrayOutline): BufferGeometry {
  const first = roundedOutline(outer)
  const second = roundedOutline(inner)
  const positions: number[] = []
  const indices: number[] = []
  first.forEach((point, index) => {
    positions.push(...point, ...second[index]!)
    const next = (index + 1) % first.length
    indices.push(index * 2, next * 2, index * 2 + 1, next * 2, next * 2 + 1, index * 2 + 1)
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function trayFloor(outline: TrayOutline): BufferGeometry {
  const perimeter = roundedOutline(outline)
  const positions = [0, outline.y, 0, ...perimeter.flat()]
  const indices: number[] = []
  perimeter.forEach((_, index) => indices.push(0, index + 1, ((index + 1) % perimeter.length) + 1))
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

type Point3 = [number, number, number]

function polygonGeometry(points: Point3[], indices: number[]): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points.flat(), 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function quadGeometry(points: [Point3, Point3, Point3, Point3]): BufferGeometry {
  return polygonGeometry(points, [0, 1, 2, 0, 2, 3])
}

function triangleGeometry(points: [Point3, Point3, Point3]): BufferGeometry {
  return polygonGeometry(points, [0, 1, 2])
}

function Tray({ a, b, c }: { a: number; b: number; c: number }) {
  const width = a / 10
  const depth = b / 10
  const height = c / 10
  const parts = useMemo(() => {
    const bottom = { width: width * .93, depth: depth * .93, radius: .17, y: -height / 2 }
    const shoulder = { width: width * .985, depth: depth * .985, radius: .23, y: height / 2 - .1 }
    const lipOutsideLow = { width: width * 1.04, depth: depth * 1.055, radius: .27, y: height / 2 - .09 }
    const lipOutsideTop = { ...lipOutsideLow, y: height / 2 + .03 }
    const lipInsideTop = { width: width * .925, depth: depth * .9, radius: .19, y: lipOutsideTop.y }
    const insideBottom = { width: width * .84, depth: depth * .82, radius: .14, y: -height / 2 + .11 }
    return {
      shell: trayBand(shoulder, bottom),
      lipSide: trayBand(lipOutsideTop, lipOutsideLow),
      lipTop: trayBand(lipOutsideTop, lipInsideTop),
      lipUnder: trayBand(lipOutsideLow, shoulder),
      interior: trayBand(lipInsideTop, insideBottom),
      floor: trayFloor(insideBottom),
      underside: trayFloor(bottom),
    }
  }, [width, depth, height])
  return <>
    <mesh geometry={parts.shell} castShadow><meshPhysicalMaterial color="#0877d8" roughness={.25} clearcoat={.65} clearcoatRoughness={.2} side={DoubleSide} /></mesh>
    <mesh geometry={parts.lipUnder} castShadow><meshPhysicalMaterial color="#0879dd" roughness={.24} clearcoat={.7} side={DoubleSide} /></mesh>
    <mesh geometry={parts.lipSide} castShadow><meshPhysicalMaterial color="#0877da" roughness={.19} clearcoat={.8} side={DoubleSide} /></mesh>
    <mesh geometry={parts.lipTop} castShadow><meshPhysicalMaterial color="#087bdf" roughness={.2} clearcoat={.8} side={DoubleSide} /></mesh>
    <mesh geometry={parts.interior} receiveShadow><meshPhysicalMaterial color="#0765c5" roughness={.31} clearcoat={.3} side={DoubleSide} /></mesh>
    <mesh geometry={parts.floor} receiveShadow><meshStandardMaterial color="#0759ad" roughness={.4} side={DoubleSide} /></mesh>
    <mesh geometry={parts.underside}><meshStandardMaterial color="#075eaf" roughness={.36} side={DoubleSide} /></mesh>
    <ExampleDimension from={[-width / 2, height / 2 + .28, -depth / 2]} to={[width / 2, height / 2 + .28, -depth / 2]} label={`${a} cm`} />
    <ExampleDimension from={[-width / 2 - .16, height / 2 + .2, -depth / 2]} to={[-width / 2 - .16, height / 2 + .2, depth / 2]} label={`${b} cm`} />
    <ExampleDimension from={[width / 2 + .22, -height / 2, depth / 2]} to={[width / 2 + .22, height / 2, depth / 2]} label={`${c} cm`} />
  </>
}

function MilkCarton({ a, b, c }: { a: number; b: number; c: number }) {
  const width = a * .115
  const depth = b * .115
  const height = c * .115
  const bottomY = -height / 2
  const topY = height / 2
  const { front, side } = useTexture({
    front: '/question-bank/visual/rectangular_prism/milk-carton-front-3d.webp',
    side: '/question-bank/visual/rectangular_prism/milk-carton-side-3d.webp',
  })
  useEffect(() => {
    front.colorSpace = SRGBColorSpace
    side.colorSpace = SRGBColorSpace
    front.needsUpdate = true
    side.needsUpdate = true
  }, [front, side])
  const lid = useMemo(() => ({
    // The source illustration has a folded black closure rather than a pitched roof.
    frontFold: triangleGeometry([
      [-width / 2 + .01, topY + .024, depth / 2 + .006],
      [-width * .08, topY + .024, depth / 2 + .006],
      [-width * .08, topY - height * .12, depth / 2 + .006],
    ]),
    sideFold: triangleGeometry([
      [-width / 2 - .006, topY + .024, -depth / 2 + .01],
      [-width / 2 - .006, topY + .024, depth * .2],
      [-width / 2 - .006, topY - height * .12, -depth / 2 + .01],
    ]),
    frontSeam: quadGeometry([
      [-width / 2 + .008, topY + .027, -depth / 2 + .015],
      [-width * .08, topY + .027, -depth / 2 + .015],
      [-width * .08, topY + .027, depth * .18],
      [-width / 2 + .008, topY + .027, depth * .18],
    ]),
  }), [depth, height, topY, width])
  return <>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[width, height, depth]} />
      {/* BoxGeometry order: +x, -x, +y, -y, +z, -z. */}
      <meshStandardMaterial attach="material-0" map={side} color="#ffffff" roughness={.58} />
      <meshStandardMaterial attach="material-1" map={side} color="#ffffff" roughness={.58} />
      <meshStandardMaterial attach="material-2" color="#d75d90" roughness={.58} />
      <meshStandardMaterial attach="material-3" color="#211f23" roughness={.7} />
      <meshStandardMaterial attach="material-4" map={front} color="#ffffff" roughness={.58} />
      <meshStandardMaterial attach="material-5" map={front} color="#ffffff" roughness={.58} />
    </mesh>
    <mesh geometry={lid.frontFold} castShadow><meshStandardMaterial color="#242326" roughness={.68} side={DoubleSide} /></mesh>
    <mesh geometry={lid.sideFold} castShadow><meshStandardMaterial color="#1b1a1d" roughness={.68} side={DoubleSide} /></mesh>
    <mesh geometry={lid.frontSeam} castShadow><meshStandardMaterial color="#0f0f11" roughness={.72} side={DoubleSide} /></mesh>
    <ExampleDimension from={[-width / 2, bottomY - .23, depth / 2 + .08]} to={[width / 2, bottomY - .23, depth / 2 + .08]} label={`${a} cm`} />
    <ExampleDimension from={[width / 2 + .08, bottomY - .31, -depth / 2]} to={[width / 2 + .08, bottomY - .31, depth / 2]} label={`${b} cm`} />
    <ExampleDimension from={[width / 2 + .24, bottomY, -depth / 2 - .12]} to={[width / 2 + .24, topY, -depth / 2 - .12]} label={`${c} cm`} />
  </>
}

export function RectangularPrismExample3D({ example }: { example: GuidedExample }) {
  const isTray = example.id === 'rectangular-prism-example-plastic-tray'
  const { a, b, c } = example.params
  const [webglReady, setWebglReady] = useState(false)
  const fallback = <div className="student-example-3d-fallback">
    <img src={example.visualAsset} alt={`Hình minh họa cho ${example.title}`} />
    <p>Thiết bị chưa mở được mô hình 3D.</p>
  </div>
  if (typeof a !== 'number' || typeof b !== 'number' || typeof c !== 'number' || a <= 0 || b <= 0 || c <= 0) return fallback

  return <figure className="student-example-3d" aria-label="Mô hình 3D tương tác">
    <div className="student-example-3d-canvas">
      <ExampleSceneBoundary fallback={fallback}>
        <Canvas shadows camera={{ position: isTray ? [4.8, 2.2, 6] : [-3.2, 1.05, 4.2], fov: 38 }} onCreated={() => setWebglReady(true)}>
          <ResponsiveCamera />
          <color attach="background" args={['#edf7fc']} />
          <ambientLight intensity={1.35} />
          <directionalLight position={[5, 8, 4]} intensity={2.1} castShadow />
          <directionalLight position={[-4, 3, -5]} intensity={.8} />
          <Suspense fallback={null}>
            {isTray ? <Tray a={a} b={b} c={c} /> : <MilkCarton a={a} b={b} c={c} />}
          </Suspense>
          <OrbitControls enablePan={false} enableDamping minDistance={2.5} maxDistance={11} minPolarAngle={Math.PI * .02} maxPolarAngle={Math.PI * .98} />
        </Canvas>
        {!webglReady && <div className="student-example-3d-loading">Đang dựng mô hình 3D...</div>}
      </ExampleSceneBoundary>
    </div>
  </figure>
}
