'use client'

import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BoxGeometry,
  BufferGeometry,
  EdgesGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineDashedMaterial,
  LineSegments,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
} from 'three'
import type { LandingShapeDefinition } from './landingShapes'
import { useLandingShape } from './LandingShapeProvider'

function indexedGeometry(vertices: number[], indexes: number[]): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setIndex(indexes)
  geometry.computeVertexNormals()
  return geometry
}

function createShapeGeometry(shape: LandingShapeDefinition): BufferGeometry {
  if (shape.geometry.kind === 'box') return new BoxGeometry(...shape.geometry.size)

  if (shape.geometry.kind === 'triangular-prism') {
    return indexedGeometry(
      shape.vertexPoints.flat(),
      [
        0, 1, 2,
        3, 5, 4,
        0, 3, 4, 0, 4, 1,
        1, 4, 5, 1, 5, 2,
        2, 5, 3, 2, 3, 0,
      ],
    )
  }

  return indexedGeometry(
    shape.vertexPoints.flat(),
    [
      0, 2, 1, 0, 3, 2,
      0, 1, 4,
      1, 2, 4,
      2, 3, 4,
      3, 0, 4,
    ],
  )
}

function ShapeLayer({
  shape,
  phase,
  transitionMs,
  reducedMotion,
}: {
  shape: LandingShapeDefinition
  phase: 'enter' | 'exit'
  transitionMs: number
  reducedMotion: boolean
}) {
  const groupRef = useRef<Group>(null)
  const dashedEdgesRef = useRef<LineSegments>(null)
  const startedAt = useRef<number | null>(null)
  const geometry = useMemo(() => createShapeGeometry(shape), [shape])
  const edgeGeometry = useMemo(() => new EdgesGeometry(geometry, 12), [geometry])
  const faceMaterial = useMemo(() => new MeshPhysicalMaterial({
    color: '#dff3ff',
    transparent: true,
    opacity: phase === 'enter' ? 0 : 0.38,
    roughness: 0.17,
    metalness: 0.03,
    transmission: 0.12,
    thickness: 0.6,
    // Let the solid edge layer respect the front faces. The dashed layer is
    // rendered underneath it so hidden edges remain visible as dashed lines.
    depthWrite: true,
  }), [phase])
  const edgeMaterial = useMemo(() => new LineBasicMaterial({
    color: '#0d5f9d',
    transparent: true,
    opacity: phase === 'enter' ? 0 : 1,
  }), [phase])
  const dashedEdgeMaterial = useMemo(() => new LineDashedMaterial({
    color: '#0d5f9d',
    transparent: true,
    opacity: phase === 'enter' ? 0 : 1,
    dashSize: 0.11,
    gapSize: 0.08,
    depthTest: false,
    depthWrite: false,
  }), [phase])
  const vertexMaterial = useMemo(() => new MeshStandardMaterial({
    color: '#0d5f9d',
    roughness: 0.35,
    transparent: true,
    opacity: phase === 'enter' ? 0 : 1,
  }), [phase])

  useEffect(() => () => {
    geometry.dispose()
    edgeGeometry.dispose()
    faceMaterial.dispose()
    edgeMaterial.dispose()
    dashedEdgeMaterial.dispose()
    vertexMaterial.dispose()
  }, [dashedEdgeMaterial, edgeGeometry, edgeMaterial, faceMaterial, geometry, vertexMaterial])

  useEffect(() => {
    dashedEdgesRef.current?.computeLineDistances()
  }, [edgeGeometry])

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    if (reducedMotion) {
      groupRef.current.scale.setScalar(1)
      faceMaterial.opacity = phase === 'enter' ? 0.38 : 0
      edgeMaterial.opacity = phase === 'enter' ? 1 : 0
      dashedEdgeMaterial.opacity = phase === 'enter' ? 1 : 0
      vertexMaterial.opacity = phase === 'enter' ? 1 : 0
      return
    }

    if (startedAt.current === null) startedAt.current = clock.elapsedTime
    const elapsedMs = (clock.elapsedTime - startedAt.current) * 1000
    const progress = Math.min(elapsedMs / transitionMs, 1)
    const eased = 1 - Math.pow(1 - progress, 3)
    const opacity = phase === 'enter' ? eased : 1 - eased
    const scale = phase === 'enter' ? 0.82 + (0.18 * eased) : 1 + (0.12 * eased)

    groupRef.current.scale.setScalar(scale)
    groupRef.current.rotation.z = phase === 'enter' ? (1 - eased) * -0.16 : eased * 0.12
    faceMaterial.opacity = 0.38 * opacity
    edgeMaterial.opacity = opacity
    dashedEdgeMaterial.opacity = opacity
    vertexMaterial.opacity = opacity
  })

  return (
    <group ref={groupRef} rotation={[-0.34, 0.62, 0.04]}>
      <mesh geometry={geometry} material={faceMaterial} />
      <lineSegments ref={dashedEdgesRef} geometry={edgeGeometry} material={dashedEdgeMaterial} />
      <lineSegments geometry={edgeGeometry} material={edgeMaterial} />
      {shape.vertexPoints.map((position) => (
        <mesh key={position.join(':')} position={position} material={vertexMaterial}>
          <sphereGeometry args={[0.065, 18, 18]} />
        </mesh>
      ))}
    </group>
  )
}

function LandingShapeScene() {
  const { shape, previousShape, reducedMotion, transitionMs } = useLandingShape()
  const [interacting, setInteracting] = useState(false)

  return (
    <>
      <ambientLight intensity={1.8} />
      <directionalLight position={[4, 7, 5]} intensity={2.2} color="#ffffff" />
      <directionalLight position={[-4, -1, 2]} intensity={0.7} color="#83d9ff" />
      {previousShape ? (
        <ShapeLayer
          key={`previous-${previousShape.key}-${shape.key}`}
          shape={previousShape}
          phase="exit"
          transitionMs={transitionMs}
          reducedMotion={reducedMotion}
        />
      ) : null}
      <ShapeLayer
        key={`current-${shape.key}`}
        shape={shape}
        phase="enter"
        transitionMs={transitionMs}
        reducedMotion={reducedMotion}
      />
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.055}
        rotateSpeed={0.55}
        autoRotate={!reducedMotion && !interacting}
        autoRotateSpeed={1.35}
        onStart={() => setInteracting(true)}
        onEnd={() => setInteracting(false)}
      />
    </>
  )
}

export default function LandingGeometryCanvas() {
  const [failed, setFailed] = useState(false)

  if (failed) return <div className="landing-cube-fallback" aria-hidden="true"><i /><i /><i /></div>

  return (
    <Canvas
      dpr={[1, 1.55]}
      camera={{ position: [4.9, 3.9, 5.8], fov: 42 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0)
        gl.domElement.addEventListener('webglcontextlost', () => setFailed(true), { once: true })
      }}
      fallback={<div className="landing-cube-fallback" aria-hidden="true"><i /><i /><i /></div>}
    >
      <LandingShapeScene />
    </Canvas>
  )
}
