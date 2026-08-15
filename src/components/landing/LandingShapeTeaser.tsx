'use client'

import { useLandingShape } from './LandingShapeProvider'
import { LandingFoldingIsland } from './LandingFoldingIsland'

export function LandingShapeTeaser() {
  const { shape } = useLandingShape()

  return (
    <section className="landing-cube-teaser" aria-labelledby="shape-teaser-title">
      <div className="landing-teaser-visual">
        <p className="landing-net-label" aria-live="polite"><span>Gấp và mở liên tục</span><b>{shape.name}</b></p>
        <div
          className="landing-folding-canvas"
          role="img"
          aria-label={`${shape.name} liên tục gấp thành khối 3D và mở ra hình khai triển 2D`}
        >
          <LandingFoldingIsland />
        </div>
      </div>
      <div className="landing-teaser-copy">
        <p>Từ khối 3D đến hình khai triển</p>
        <h2 id="shape-teaser-title">Mở một khối hình để nhìn rõ từng mặt.</h2>
        <p><b>{shape.name}:</b> {shape.lessonNote} Mỗi hình khối có một hành trình quan sát, hình thành công thức và luyện tập riêng.</p>
        <dl aria-label={`Số liệu của ${shape.name.toLowerCase()}`}>
          <div><dt>Mặt</dt><dd key={`${shape.key}-teaser-faces`}>{shape.faces}</dd></div>
          <div><dt>Cạnh</dt><dd key={`${shape.key}-teaser-edges`}>{shape.edges}</dd></div>
          <div><dt>Đỉnh</dt><dd key={`${shape.key}-teaser-vertices`}>{shape.vertices}</dd></div>
        </dl>
      </div>
    </section>
  )
}
