'use client'

import dynamic from 'next/dynamic'

const LandingGeometryCanvas = dynamic(() => import('./LandingGeometryCanvas'), {
  ssr: false,
  loading: () => <div className="landing-cube-fallback" aria-hidden="true"><i /><i /><i /></div>,
})

export function LandingGeometryIsland() {
  return <LandingGeometryCanvas />
}
