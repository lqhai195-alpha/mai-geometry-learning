'use client'

import { LandingGeometryIsland } from './LandingGeometryIsland'
import { useLandingShape } from './LandingShapeProvider'

export function LandingHeroVisual() {
  const { shape } = useLandingShape()

  return (
    <div
      className="landing-hero-visual"
      aria-label={`Mô hình ${shape.label} tự xoay và có thể kéo bằng chuột hoặc ngón tay`}
    >
      <div className="landing-orbit landing-orbit-one" aria-hidden="true" />
      <div className="landing-orbit landing-orbit-two" aria-hidden="true" />
      <div className="landing-canvas-shell">
        <LandingGeometryIsland />
      </div>
      <p className="landing-active-shape" aria-live="polite">
        <span>Đang quan sát</span>
        <b key={shape.key}>{shape.name}</b>
      </p>
      <div className="landing-geometry-note landing-note-face"><span>Mặt</span><b key={`${shape.key}-faces`}>{shape.faces}</b></div>
      <div className="landing-geometry-note landing-note-edge"><span>Cạnh</span><b key={`${shape.key}-edges`}>{shape.edges}</b></div>
      <div className="landing-geometry-note landing-note-vertex"><span>Đỉnh</span><b key={`${shape.key}-vertices`}>{shape.vertices}</b></div>
    </div>
  )
}
