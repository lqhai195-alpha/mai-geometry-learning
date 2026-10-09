'use client'

import { Html, Line } from '@react-three/drei'
import { Quaternion, Vector3 } from 'three'

type Point3 = [number, number, number]

export function ExampleDimension({ from, to, label }: { from: Point3; to: Point3; label: string }) {
  const start = new Vector3(...from)
  const end = new Vector3(...to)
  const delta = end.clone().sub(start)
  const length = delta.length()
  if (length < 0.001) return null
  const direction = delta.normalize()
  const arrowLength = Math.min(length * 0.12, Math.max(0.12, length * 0.06))
  const up = new Vector3(0, 1, 0)
  const midpoint = start.clone().add(end).multiplyScalar(0.5)
  const arrows = [
    { position: start.clone().addScaledVector(direction, arrowLength / 2), quaternion: new Quaternion().setFromUnitVectors(up, direction.clone().negate()) },
    { position: end.clone().addScaledVector(direction, -arrowLength / 2), quaternion: new Quaternion().setFromUnitVectors(up, direction) },
  ]
  return <>
    <Line points={[from, to]} color="#1299d4" lineWidth={2} depthTest={false} depthWrite={false} renderOrder={9} />
    {arrows.map(({ position, quaternion }, index) => <mesh key={index} position={position} quaternion={quaternion} renderOrder={9}>
      <coneGeometry args={[arrowLength * .32, arrowLength, 10]} />
      <meshBasicMaterial color="#1299d4" depthTest={false} />
    </mesh>)}
    <Html position={midpoint} center zIndexRange={[910, 100]}><span className="student-example-3d-measure">{label}</span></Html>
  </>
}
