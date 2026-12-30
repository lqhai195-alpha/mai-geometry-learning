import type { CSSProperties } from 'react'
import { LessonMath } from '@/components/learning/LessonMath'
import styles from './AreaUnfoldScene.module.css'

export type AreaUnfoldShape = 'triangular_pyramid' | 'square_pyramid' | 'cone'
export type AreaUnfoldStage = 'closed' | 'net' | 'strip'

const SHAPES = {
  triangular_pyramid: { name: 'hình chóp tam giác đều', faces: '3 tam giác cân' },
  square_pyramid: { name: 'hình chóp tứ giác đều', faces: '4 tam giác cân' },
  cone: { name: 'hình nón', faces: '1 hình quạt tròn' },
} as const

const STAGES = {
  closed: 'Khối ban đầu',
  net: 'Hình khai triển gồm mặt đáy và các mặt bên',
  strip: 'Chỉ giữ các mặt xung quanh để tính diện tích',
} as const

function wingStyle(x: number, y: number, delay: number): CSSProperties {
  return { transformOrigin: `${x}px ${y}px`, transitionDelay: `${delay}ms` }
}

export function AreaUnfoldScene({ shape, stage }: { shape: AreaUnfoldShape; stage: AreaUnfoldStage }) {
  const info = SHAPES[shape]
  return (
    <section className={styles.lab} data-open={stage !== 'closed'} data-lateral={stage === 'strip'} aria-label={`Khai triển ${info.name}`}>
      <div className={styles.caption}><span>Hình thành công thức</span><strong>Diện tích xung quanh</strong></div>
      <div className={styles.visual}>
        <svg className={styles.scene} viewBox="0 0 770 480" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`${info.name}: ${STAGES[stage]}`}>
          {shape === 'cone' ? <>
            <ClosedCone />
            <ConeNet />
          </> : <>
            <ClosedPyramid square={shape === 'square_pyramid'} />
            <PyramidNet square={shape === 'square_pyramid'} />
          </>}
        </svg>
        {shape !== 'cone' && stage !== 'closed' && (
          <div className={styles.netFormula}>
            <span>{shape === 'square_pyramid' ? '4' : '3'} mặt bên:</span>
            <LessonMath
              text={`${shape === 'square_pyramid' ? 4 : 3} · (a · d)/2 = p · d`}
              latex={`${shape === 'square_pyramid' ? 4 : 3}\\cdot\\dfrac{a\\cdot d}{2}=p\\cdot d`}
            />
          </div>
        )}
      </div>
      <div className={styles.readout} aria-live="polite">
        <b>{stage === 'closed' ? 'Quan sát khối' : stage === 'net' ? 'Đã trải phẳng' : 'Diện tích xung quanh'}</b>
        <span>{stage === 'closed' ? 'Chọn bước 2 để trải hình.' : stage === 'net' ? `Mặt đáy và ${info.faces} đã được trải phẳng.` : `Chỉ cộng diện tích của ${info.faces}.`}</span>
      </div>
    </section>
  )
}

function ClosedPyramid({ square }: { square: boolean }) {
  return <g className={styles.closed}>
    <ellipse cx="385" cy="404" rx="171" ry="13" fill="#dbe8ef" />
    {square ? <>
      <path d="M385 92 L250 320 L385 270 Z" fill="#e5f2fa" stroke="#4289b6" strokeDasharray="6 6" strokeWidth="2" />
      <path d="M385 92 L385 270 L520 320 Z" fill="#d4eafa" stroke="#4289b6" strokeDasharray="6 6" strokeWidth="2" />
      <path d="M385 92 L250 320 L385 375 Z" fill="#9bcff0" stroke="#4289b6" strokeWidth="2.5" />
      <path d="M385 92 L385 375 L520 320 Z" fill="#76bae8" stroke="#4289b6" strokeWidth="2.5" />
      <path d="M250 320 L385 270 L520 320 M385 92 L385 325" fill="none" stroke="#4289b6" strokeDasharray="6 6" strokeWidth="2" />
    </> : <>
      {/* Keep the shared S-to-front-vertex edge out of the face outlines so
          the actual altitude SO remains visibly dashed. */}
      <path d="M385 92 L245 332 L525 332 Z" fill="#dceefa" />
      <path d="M385 92 L245 332 L385 390 Z" fill="#9bcff0" />
      <path d="M385 92 L385 390 L525 332 Z" fill="#76bae8" />
      <path d="M385 92 L245 332 M245 332 L385 390 M385 390 L525 332 M525 332 L385 92" fill="none" stroke="#4289b6" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M245 332 L525 332 M385 92 L385 332" fill="none" stroke="#4289b6" strokeDasharray="8 7" strokeWidth="2.5" />
    </>}
    <text x="391" y="83" className={styles.point}>S</text>
    <text x="445" y="375" className={styles.measure}>a</text>
    <text x="385" y="455" className={styles.shapeName}>{square ? 'Hình chóp tứ giác đều' : 'Hình chóp tam giác đều'}</text>
  </g>
}

function PyramidNet({ square }: { square: boolean }) {
  return <g className={styles.net}>
    {square ? <>
      <rect className={styles.base} x="325" y="185" width="120" height="120" />
      <polygon className={styles.wing} style={wingStyle(385, 185, 80)} points="325,185 445,185 385,45" />
      <polygon className={styles.wing} style={wingStyle(445, 245, 160)} points="445,185 445,305 585,245" />
      <polygon className={styles.wing} style={wingStyle(385, 305, 240)} points="325,305 445,305 385,445" />
      <polygon className={styles.wing} style={wingStyle(325, 245, 320)} points="325,185 325,305 185,245" />
      {/* SH is perpendicular to the base edge. Close the small square so the
          right-angle marker reads as a marker instead of an open corner. */}
      <path className={styles.slantHeight} d="M385 305 V445 M385 305 H397 V317 H385 Z" />
      <text x="385" y="250" className={`${styles.baseLabel} ${styles.baseOnly}`}>Đáy vuông</text>
      <text x="398" y="380" className={styles.measure}>d</text>
      <text x="385" y="327" className={styles.measure}>a</text>
    </> : <>
      <polygon className={styles.base} points="385,150 295,305 475,305" />
      <polygon className={styles.wing} style={wingStyle(340, 227, 80)} points="385,150 295,305 232,165" />
      <polygon className={styles.wing} style={wingStyle(430, 227, 180)} points="385,150 475,305 538,165" />
      <polygon className={styles.wing} style={wingStyle(385, 305, 280)} points="295,305 475,305 385,430" />
      <path className={styles.slantHeight} d="M385 305 V430 M385 305 H397 V317 H385 Z" />
      <text x="385" y="253" className={`${styles.baseLabel} ${styles.baseOnly}`}>Đáy tam giác</text>
      <text x="397" y="367" className={styles.measure}>d</text>
      <text x="385" y="327" className={styles.measure}>a</text>
    </>}
  </g>
}

function ClosedCone() {
  return <g className={styles.closed}>
    <ellipse cx="385" cy="405" rx="172" ry="13" fill="#dbe8ef" />
    <path d="M385 82 L240 345 A145 43 0 0 0 530 345 Z" fill="#93caed" stroke="#4289b6" strokeWidth="2.5" />
    <path d="M240 345 A145 43 0 0 1 530 345" fill="none" stroke="#4289b6" strokeWidth="2" strokeDasharray="6 6" />
    <path d="M385 82 L385 345 M385 345 H530" fill="none" stroke="#4289b6" strokeDasharray="6 6" strokeWidth="2" />
    <text x="393" y="210" className={styles.measure}>h</text>
    <text x="466" y="337" className={styles.measure}>R</text>
    <text x="478" y="215" className={styles.measure}>l</text>
    <text x="385" y="455" className={styles.shapeName}>Hình nón</text>
  </g>
}

function ConeNet() {
  return <g className={styles.net}>
    <path className={styles.sector} d="M385 82 L211.8 240.8 A235 235 0 0 0 558.2 240.8 Z" />
    <path className={styles.base} d="M447 394 A62 62 0 1 1 323 394 A62 62 0 1 1 447 394 Z" />
    <path className={`${styles.radius} ${styles.baseOnly}`} d="M385 394 H447" />
    <text x="397" y="174" className={styles.measure}>l</text>
    <text x="385" y="314" className={styles.measure}>Cung = 2πR</text>
    <text x="420" y="387" className={`${styles.measure} ${styles.baseOnly}`}>R</text>
    <text x="385" y="475" className={styles.shapeName}>Mặt xung quanh là hình quạt bán kính l</text>
  </g>
}
