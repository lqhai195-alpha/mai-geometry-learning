'use client'

import dynamic from 'next/dynamic'
import { useLandingShape } from './LandingShapeProvider'

const LandingFoldingCanvas = dynamic(() => import('./LandingFoldingCanvas'), {
  ssr: false,
  loading: () => <FoldingFallback />,
})

function FoldingFallback() {
  const { shape } = useLandingShape()

  return (
    <svg className="landing-folding-fallback" viewBox="0 0 300 260" aria-hidden="true">
      {shape.netFaces.map((face) => (
        <polygon key={face.points} points={face.points} />
      ))}
    </svg>
  )
}

export function LandingFoldingIsland() {
  return <LandingFoldingCanvas />
}
