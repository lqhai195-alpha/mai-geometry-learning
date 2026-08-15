'use client'

import { Edges } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import { DoubleSide, Group, MathUtils, Shape, ShapeGeometry } from 'three'
import { useLandingShape } from './LandingShapeProvider'
import type { LandingShapeKey } from './landingShapes'

const FOLD_CYCLE_SECONDS = 10

function easeInOut(value: number): number {
  return value < 0.5 ? 4 * value * value * value : 1 - Math.pow(-2 * value + 2, 3) / 2
}

function foldingAmount(elapsed: number): number {
  const phase = elapsed % FOLD_CYCLE_SECONDS
  if (phase < 0.7) return 1
  if (phase < 3.8) return 1 - easeInOut((phase - 0.7) / 3.1)
  if (phase < 5.1) return 0
  if (phase < 8.2) return easeInOut((phase - 5.1) / 3.1)
  return 1
}

function PanelMaterial() {
  return (
    <meshPhysicalMaterial
      color="#a9ddf5"
      transparent
      opacity={0.34}
      roughness={0.28}
      metalness={0.02}
      side={DoubleSide}
      depthWrite={false}
    />
  )
}

function RectanglePanel({
  width,
  height,
  position = [0, 0, 0],
}: {
  width: number
  height: number
  position?: [number, number, number]
}) {
  return (
    <mesh position={position}>
      <planeGeometry args={[width, height]} />
      <PanelMaterial />
      <Edges threshold={10} color="#f5fbff" lineWidth={1.7} />
    </mesh>
  )
}

function PolygonPanel({ points }: { points: [number, number][] }) {
  const geometry = useMemo(() => {
    const shape = new Shape()
    const firstPoint = points[0] ?? [0, 0]
    shape.moveTo(...firstPoint)
    points.slice(1).forEach((point) => shape.lineTo(...point))
    shape.closePath()
    return new ShapeGeometry(shape)
  }, [points])

  return (
    <mesh geometry={geometry}>
      <PanelMaterial />
      <Edges threshold={10} color="#f5fbff" lineWidth={1.7} />
    </mesh>
  )
}

function setRigPose(group: Group | null, fold: number, elapsed: number, unfoldedOffsetX = 0) {
  if (!group) return
  group.rotation.x = -0.42 * fold
  group.rotation.y = (0.54 + Math.sin(elapsed * 0.72) * 0.16) * fold
  group.rotation.z = -0.08 + Math.sin(elapsed * 0.48) * 0.035 * fold
  group.position.x = unfoldedOffsetX * (1 - fold)
  group.position.y = Math.sin(elapsed * 0.8) * 0.05 * fold
}

function BoxFoldingRig({ rectangular }: { rectangular: boolean }) {
  const rig = useRef<Group>(null)
  const startedAt = useRef<number | null>(null)
  const left = useRef<Group>(null)
  const right = useRef<Group>(null)
  const back = useRef<Group>(null)
  const top = useRef<Group>(null)
  const bottom = useRef<Group>(null)
  const { reducedMotion } = useLandingShape()
  const width = rectangular ? 1.78 : 1.5
  const height = rectangular ? 1.24 : 1.5
  const depth = rectangular ? 1.04 : 1.5

  useFrame(({ clock }) => {
    if (startedAt.current === null) startedAt.current = clock.elapsedTime
    const elapsed = clock.elapsedTime - startedAt.current
    const fold = reducedMotion ? 0 : foldingAmount(elapsed)
    setRigPose(rig.current, fold, elapsed, -width / 2)
    if (left.current) left.current.rotation.y = MathUtils.lerp(0, Math.PI / 2, fold)
    if (right.current) right.current.rotation.y = MathUtils.lerp(0, -Math.PI / 2, fold)
    if (back.current) back.current.rotation.y = MathUtils.lerp(0, -Math.PI / 2, fold)
    if (top.current) top.current.rotation.x = MathUtils.lerp(0, Math.PI / 2, fold)
    if (bottom.current) bottom.current.rotation.x = MathUtils.lerp(0, -Math.PI / 2, fold)
  })

  return (
    <group ref={rig} scale={1.03}>
      <RectanglePanel width={width} height={height} />
      <group ref={left} position={[-width / 2, 0, 0]}>
        <RectanglePanel width={depth} height={height} position={[-depth / 2, 0, 0]} />
      </group>
      <group ref={right} position={[width / 2, 0, 0]}>
        <RectanglePanel width={depth} height={height} position={[depth / 2, 0, 0]} />
        <group ref={back} position={[depth, 0, 0]}>
          <RectanglePanel width={width} height={height} position={[width / 2, 0, 0]} />
        </group>
      </group>
      <group ref={top} position={[0, height / 2, 0]}>
        <RectanglePanel width={width} height={depth} position={[0, depth / 2, 0]} />
      </group>
      <group ref={bottom} position={[0, -height / 2, 0]}>
        <RectanglePanel width={width} height={depth} position={[0, -depth / 2, 0]} />
      </group>
    </group>
  )
}

function TriangularPrismFoldingRig() {
  const rig = useRef<Group>(null)
  const startedAt = useRef<number | null>(null)
  const left = useRef<Group>(null)
  const right = useRef<Group>(null)
  const top = useRef<Group>(null)
  const bottom = useRef<Group>(null)
  const { reducedMotion } = useLandingShape()
  const side = 1.5
  const length = 2.18
  const triangleHeight = side * Math.sqrt(3) / 2

  useFrame(({ clock }) => {
    if (startedAt.current === null) startedAt.current = clock.elapsedTime
    const elapsed = clock.elapsedTime - startedAt.current
    const fold = reducedMotion ? 0 : foldingAmount(elapsed)
    setRigPose(rig.current, fold, elapsed)
    if (left.current) left.current.rotation.y = MathUtils.lerp(0, Math.PI * 2 / 3, fold)
    if (right.current) right.current.rotation.y = MathUtils.lerp(0, -Math.PI * 2 / 3, fold)
    if (top.current) top.current.rotation.x = MathUtils.lerp(0, Math.PI / 2, fold)
    if (bottom.current) bottom.current.rotation.x = MathUtils.lerp(0, -Math.PI / 2, fold)
  })

  return (
    <group ref={rig} scale={1.02}>
      <RectanglePanel width={side} height={length} />
      <group ref={left} position={[-side / 2, 0, 0]}>
        <RectanglePanel width={side} height={length} position={[-side / 2, 0, 0]} />
      </group>
      <group ref={right} position={[side / 2, 0, 0]}>
        <RectanglePanel width={side} height={length} position={[side / 2, 0, 0]} />
      </group>
      <group ref={top} position={[0, length / 2, 0]}>
        <PolygonPanel points={[[-side / 2, 0], [side / 2, 0], [0, triangleHeight]]} />
      </group>
      <group ref={bottom} position={[0, -length / 2, 0]}>
        <PolygonPanel points={[[-side / 2, 0], [0, -triangleHeight], [side / 2, 0]]} />
      </group>
    </group>
  )
}

function SquarePyramidFoldingRig() {
  const rig = useRef<Group>(null)
  const startedAt = useRef<number | null>(null)
  const left = useRef<Group>(null)
  const right = useRef<Group>(null)
  const top = useRef<Group>(null)
  const bottom = useRef<Group>(null)
  const { reducedMotion } = useLandingShape()
  const side = 1.64
  const pyramidHeight = 1.48
  const slantHeight = Math.sqrt(pyramidHeight * pyramidHeight + (side / 2) * (side / 2))
  const closedAngle = Math.acos(-side / (2 * slantHeight))

  useFrame(({ clock }) => {
    if (startedAt.current === null) startedAt.current = clock.elapsedTime
    const elapsed = clock.elapsedTime - startedAt.current
    const fold = reducedMotion ? 0 : foldingAmount(elapsed)
    setRigPose(rig.current, fold, elapsed)
    if (left.current) left.current.rotation.y = MathUtils.lerp(0, closedAngle, fold)
    if (right.current) right.current.rotation.y = MathUtils.lerp(0, -closedAngle, fold)
    if (top.current) top.current.rotation.x = MathUtils.lerp(0, closedAngle, fold)
    if (bottom.current) bottom.current.rotation.x = MathUtils.lerp(0, -closedAngle, fold)
  })

  return (
    <group ref={rig} scale={1.02}>
      <RectanglePanel width={side} height={side} />
      <group ref={left} position={[-side / 2, 0, 0]}>
        <PolygonPanel points={[[0, -side / 2], [-slantHeight, 0], [0, side / 2]]} />
      </group>
      <group ref={right} position={[side / 2, 0, 0]}>
        <PolygonPanel points={[[0, -side / 2], [0, side / 2], [slantHeight, 0]]} />
      </group>
      <group ref={top} position={[0, side / 2, 0]}>
        <PolygonPanel points={[[-side / 2, 0], [side / 2, 0], [0, slantHeight]]} />
      </group>
      <group ref={bottom} position={[0, -side / 2, 0]}>
        <PolygonPanel points={[[-side / 2, 0], [0, -slantHeight], [side / 2, 0]]} />
      </group>
    </group>
  )
}

function FoldingRig({ shapeKey }: { shapeKey: LandingShapeKey }) {
  if (shapeKey === 'cube') return <BoxFoldingRig rectangular={false} />
  if (shapeKey === 'rectangular-prism') return <BoxFoldingRig rectangular />
  if (shapeKey === 'triangular-prism') return <TriangularPrismFoldingRig />
  return <SquarePyramidFoldingRig />
}

export default function LandingFoldingCanvas() {
  const { shape, reducedMotion, shapeRevision } = useLandingShape()
  const [failed, setFailed] = useState(false)

  if (failed) return <div className="landing-folding-error" aria-hidden="true" />

  return (
    <Canvas
      frameloop={reducedMotion ? 'demand' : 'always'}
      dpr={[1, 1.45]}
      camera={{ position: [0, 0, 8.8], fov: 37 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0)
        gl.domElement.addEventListener('webglcontextlost', () => setFailed(true), { once: true })
      }}
    >
      <ambientLight intensity={2.4} />
      <directionalLight position={[3, 5, 7]} intensity={2.1} color="#ffffff" />
      <directionalLight position={[-4, -2, 4]} intensity={0.8} color="#72c6ee" />
      <FoldingRig key={`${shape.key}-${shapeRevision}`} shapeKey={shape.key} />
    </Canvas>
  )
}
