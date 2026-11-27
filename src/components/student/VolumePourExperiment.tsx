'use client'

import { useEffect, useId, useState } from 'react'
import {
  nextPourMilestone,
  pourSnapshot,
  POUR_TOTAL_MS,
  type PourSnapshot,
} from '@/modules/learning/presentation/volumePourTimeline'
import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'
import { LessonMath } from '@/components/learning/LessonMath'
import styles from './VolumePourExperiment.module.css'

export type VolumePourShapeKey = 'triangular_pyramid' | 'square_pyramid' | 'cone'

export type PourContent = {
  key: VolumePourShapeKey
  sourceName: string
  receiverName: string
  sourceShort: string
  receiverShort: string
  sourceVolume: string
  receiverVolume: string
  receiverFormula: string
  formula: string
  baseAreaNote: string
}

const POUR_CONTENT: Record<VolumePourShapeKey, PourContent> = {
  triangular_pyramid: {
    key: 'triangular_pyramid',
    sourceName: 'Hình chóp tam giác đều',
    receiverName: 'Lăng trụ đứng tam giác',
    sourceShort: 'hình chóp', receiverShort: 'lăng trụ',
    sourceVolume: 'Vchóp', receiverVolume: 'Vlăng trụ',
    receiverFormula: 'Sđáy × h',
    formula: 'V = (1/3)Sđáy.h',
    baseAreaNote: 'Hai hình có cùng diện tích đáy Sđáy và cùng chiều cao h.',
  },
  square_pyramid: {
    key: 'square_pyramid',
    sourceName: 'Hình chóp tứ giác đều',
    receiverName: 'Hình hộp đáy vuông',
    sourceShort: 'hình chóp', receiverShort: 'hình hộp',
    sourceVolume: 'Vchóp', receiverVolume: 'Vhộp',
    receiverFormula: 'Sđáy × h = a² × h',
    formula: 'V = (1/3)Sđáy.h = (1/3)a²h',
    baseAreaNote: 'Hai hình có cùng đáy vuông cạnh a và cùng chiều cao h.',
  },
  cone: {
    key: 'cone',
    sourceName: 'Hình nón',
    receiverName: 'Hình trụ',
    sourceShort: 'hình nón', receiverShort: 'hình trụ',
    sourceVolume: 'Vnón', receiverVolume: 'Vtrụ',
    receiverFormula: 'πR²h',
    formula: 'V = (1/3)πR²h',
    baseAreaNote: 'Hai hình có cùng bán kính đáy R và cùng chiều cao h.',
  },
}

export function getVolumePourContent(key: CoreLessonKey): PourContent | null {
  return key === 'triangular_pyramid' || key === 'square_pyramid' || key === 'cone'
    ? POUR_CONTENT[key]
    : null
}

export function useVolumePourExperiment(active: boolean, lessonKey: CoreLessonKey) {
  const [elapsedMs, setElapsedMs] = useState(0)
  const [running, setRunning] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (!active) setRunning(false)
  }, [active])

  useEffect(() => {
    setRunning(false)
    setElapsedMs(0)
  }, [lessonKey])

  useEffect(() => {
    if (!active || !running || reducedMotion) return
    let frame = 0
    let previous = 0
    const tick = (time: number) => {
      if (previous) setElapsedMs((value) => Math.min(POUR_TOTAL_MS, value + Math.min(60, time - previous)))
      previous = time
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [active, running, reducedMotion])

  useEffect(() => {
    if (elapsedMs >= POUR_TOTAL_MS && running) setRunning(false)
  }, [elapsedMs, running])

  return {
    snapshot: pourSnapshot(elapsedMs),
    running,
    reducedMotion,
    started: elapsedMs > 0 || running,
    start: () => {
      if (elapsedMs >= POUR_TOTAL_MS) return
      if (reducedMotion) setElapsedMs(nextPourMilestone(elapsedMs))
      else setRunning(true)
    },
    pause: () => setRunning(false),
    resume: () => {
      if (elapsedMs < POUR_TOTAL_MS) setRunning(true)
    },
    reset: () => {
      setRunning(false)
      setElapsedMs(0)
    },
  }
}

export type VolumePourExperiment = ReturnType<typeof useVolumePourExperiment>

export function pourStatus(snapshot: PourSnapshot, content: PourContent): string {
  if (snapshot.phase === 'idle') return `Bình ${content.sourceShort} đang đầy nước, ${content.receiverShort} còn rỗng. Nhấn Bắt đầu để quan sát ba lần rót.`
  if (snapshot.phase === 'approach') return `Lần ${snapshot.currentPour}: đưa miệng bình ${content.sourceShort} tới sát miệng ${content.receiverShort}.`
  if (snapshot.phase === 'pour') return `Lần ${snapshot.currentPour}: nghiêng bình ${content.sourceShort} và rót nước vào ${content.receiverShort}.`
  if (snapshot.phase === 'refill') return `Lần ${snapshot.currentPour - 1} hoàn tất. Bình ${content.sourceShort} trở về và tự đầy nước cho lần tiếp theo.`
  if (snapshot.phase === 'hold') return `Lần ${snapshot.completed} hoàn tất: ${content.receiverShort} đạt ${snapshot.completed}/3 thể tích, mực nước cao ${snapshot.completed === 1 ? 'h/3' : snapshot.completed === 2 ? '2h/3' : 'h'}.`
  return `Hoàn thành: ba lần rót làm đầy ${content.receiverShort}.`
}

export function VolumePourScene({ snapshot, content }: { snapshot: PourSnapshot; content: PourContent }) {
  const id = useId().replaceAll(':', '')
  const clipId = `${id}-source-clip`
  const waterId = `${id}-water`
  const goldId = `${id}-gold`
  const sourceSurface = 145 + 210 * Math.cbrt(Math.max(0, 1 - snapshot.sourceFill))
  const sourceWaterOpacity = Math.min(0.88, snapshot.sourceFill * 6)
  const waterOffset = 225 * (1 - snapshot.receiverFill)
  const sourceTransform = `translate(${170 * snapshot.approach} ${-210 * snapshot.approach}) rotate(${snapshot.tilt} 300 355)`
  const cameraTop = 80 - 145 * snapshot.approach
  const cameraHeight = 410 + 145 * snapshot.approach

  return (
    <section className={styles.lab} aria-label={`Mô phỏng ba lần rót từ ${content.sourceName.toLowerCase()} vào ${content.receiverName.toLowerCase()}`}>
      <div className={styles.caption}><span>Hình thành công thức</span><strong>Thí nghiệm thể tích</strong></div>
      <svg className={styles.scene} viewBox={`0 ${cameraTop} 770 ${cameraHeight}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={`${content.sourceName} rót nước vào ${content.receiverName.toLowerCase()}; đã hoàn tất ${snapshot.completed} trong 3 lần rót`}>
        <defs>
          <linearGradient id={waterId} x1="0" x2="1"><stop stopColor="#168de0"/><stop offset="1" stopColor="#72d8f4"/></linearGradient>
          <linearGradient id={goldId} x1="0" x2="1"><stop stopColor="#f5b451" stopOpacity=".5"/><stop offset="1" stopColor="#f7dba6" stopOpacity=".22"/></linearGradient>
          <clipPath id={clipId}><path d="M190 145 L80 355 Q190 435 300 355 Z" /></clipPath>
        </defs>

        <ellipse cx="190" cy="423" rx="140" ry="12" fill="#dbe7f0" opacity=".8" />
        <ellipse cx="580" cy="438" rx="145" ry="12" fill="#dbe7f0" opacity=".8" />

        <g transform={sourceTransform}>
          {content.key === 'cone' ? <>
            <path d="M80 355 Q190 275 300 355 Q190 435 80 355 Z" fill="#f7dbaa" fillOpacity=".55" />
            <path d="M190 145 L80 355 L300 355 Z" fill={`url(#${goldId})`} />
          </> : <>
            {content.key === 'square_pyramid' && <path d="M190 145 L190 320 L300 355 Z" fill="#fff3d9" fillOpacity=".3" stroke="#bd8535" strokeDasharray="5 6" strokeWidth="1.5" />}
            <path d="M190 145 L80 355 L190 410 Z" fill={`url(#${goldId})`} stroke="#bd8535" strokeWidth="2.5" />
            <path d="M190 145 L190 410 L300 355 Z" fill="#f7dbaa" fillOpacity=".36" stroke="#bd8535" strokeWidth="2.5" />
            <path d="M190 145 L80 355 L300 355 Z" fill="#fff3d9" fillOpacity=".1" stroke="#bd8535" strokeDasharray="5 6" strokeWidth="1.5" />
          </>}
          {content.key === 'cone'
            ? <g clipPath={`url(#${clipId})`}>
                {snapshot.sourceFill > 0.001 && <rect x="75" y={sourceSurface} width="230" height={Math.max(0, 410 - sourceSurface)} fill={`url(#${waterId})`} opacity={sourceWaterOpacity} />}
              </g>
            : <PyramidSourceWater fill={snapshot.sourceFill} square={content.key === 'square_pyramid'} waterId={waterId} />}
          {content.key === 'cone' && <>
            {snapshot.sourceFill > 0.001 && <path d="M80 355 Q190 435 300 355 Z" fill={`url(#${waterId})`} opacity={sourceWaterOpacity} />}
            <path d="M80 355 L190 145 L300 355" fill="none" stroke="#bd8535" strokeWidth="2.5" />
            <path d="M80 355 Q190 275 300 355" fill="none" stroke="#bd8535" strokeWidth="2" strokeDasharray="6 6" />
            <path d="M80 355 Q190 435 300 355" fill="none" stroke="#bd8535" strokeWidth="2.5" />
            <circle cx="190" cy="355" r="2.5" fill="#a26b2b" />
          </>}
          {content.key === 'cone'
            ? <path d="M190 145 L190 355" fill="none" stroke="#a26b2b" strokeWidth="2.5" strokeDasharray="6 6" />
            : <path d="M80 355 L190 410 L300 355 M190 145 L190 373" fill="none" stroke="#a26b2b" strokeWidth="2.5" strokeDasharray="6 6" />}
          {content.key === 'square_pyramid' && <path d="M80 355 L190 320 L300 355" fill="none" stroke="#a26b2b" strokeWidth="1.5" strokeDasharray="5 6" />}
          {content.key === 'square_pyramid' && <text x="255" y="393" className={styles.pointLabel}>a</text>}
          {content.key === 'cone' && <>
            <path d="M190 355 H300" fill="none" stroke="#a26b2b" strokeWidth="1.5" strokeDasharray="5 6" />
            <text x="243" y="348" className={styles.pointLabel}>R</text>
          </>}
          <text x="199" y="270" className={styles.heightLabel}>h</text>
          <text x="186" y="135" className={styles.pointLabel}>S</text>
          <text x="196" y={content.key === 'cone' ? 383 : 390} className={styles.pointLabel}>O</text>
        </g>

        {content.key === 'triangular_pyramid'
          ? <TriangularPrismReceiver fill={snapshot.receiverFill} offset={waterOffset} />
          : content.key === 'square_pyramid'
            ? <SquareBoxReceiver fill={snapshot.receiverFill} offset={waterOffset} />
            : <CylinderReceiver fill={snapshot.receiverFill} offset={waterOffset} />}
        {content.key === 'square_pyramid' && <text x="602" y="218" className={styles.receiverMeasure}>a</text>}
        {content.key === 'cone' && <>
          <path d="M580 165 H690" fill="none" stroke="#3586b7" strokeWidth="1.5" strokeDasharray="5 6" />
          <text x="625" y="157" className={styles.receiverMeasure}>R</text>
        </>}
        {/* The cylinder level line meets each third mark at the side wall. */}
        <g className={styles.scale}>
          {content.key === 'cone'
            ? <path d="M458 315 H480 M458 240 H480 M458 165 H480" />
            : <path d="M458 295 H480 M458 220 H480 M458 145 H480" />}
          <SvgThird numerator={1} x={436} y={content.key === 'cone' ? 315 : 295} />
          <SvgThird numerator={2} x={436} y={content.key === 'cone' ? 240 : 220} />
          <SvgThird numerator={3} x={436} y={content.key === 'cone' ? 165 : 145} />
          <text x="703" y="260">h</text>
        </g>

        {snapshot.streamVisible && <g className={styles.stream}>
          <path d="M470 145 C495 125 520 133 545 166 L557 181" stroke="#9be8ff" strokeWidth="15" opacity=".7" />
          <path d="M470 145 C495 125 520 133 545 166 L557 181" stroke="#158fe0" strokeWidth="8" strokeDasharray="18 12" />
        </g>}
        <text x="190" y="465" className={styles.shapeLabel}>{content.sourceName}</text>
        <text x="580" y="465" className={styles.shapeLabel}>{content.receiverName}</text>
      </svg>
      <div className={styles.counter} aria-hidden="true"><b><LessonMath text={`${snapshot.completed}/3`} /></b><span>lần rót hoàn tất</span></div>
    </section>
  )
}

function SvgThird({ numerator, x, y }: { numerator: 1 | 2 | 3; x: number; y: number }) {
  return <g className={styles.scaleFraction} transform={`translate(${x} ${y})`}>
    <text x="0" y="-7">{numerator}</text>
    <path d="M-10 0 H10" />
    <text x="0" y="20">3</text>
  </g>
}

function PyramidSourceWater({ fill, square, waterId }: { fill: number; square: boolean; waterId: string }) {
  if (fill <= 0.001) return null

  // The unfilled tip is a similar pyramid: its height ratio is the cube root of its volume ratio.
  const ratio = Math.cbrt(Math.max(0, 1 - fill))
  const leftX = 190 - 110 * ratio
  const rightX = 190 + 110 * ratio
  const sideY = 145 + 210 * ratio
  const frontY = 145 + 265 * ratio
  const backY = 145 + 175 * ratio

  return <g>
    <path d={`M${leftX} ${sideY} L190 ${frontY} L190 410 L80 355 Z`} fill={`url(#${waterId})`} fillOpacity=".84" />
    <path d={`M190 ${frontY} L${rightX} ${sideY} L300 355 L190 410 Z`} fill="#39b9f4" fillOpacity=".8" />
    <path
      d={square
        ? `M${leftX} ${sideY} L190 ${backY} L${rightX} ${sideY} L190 ${frontY} Z`
        : `M${leftX} ${sideY} L${rightX} ${sideY} L190 ${frontY} Z`}
      fill="#83e2fa" fillOpacity=".88" stroke="#c6f6ff" strokeWidth="1.5"
    />
  </g>
}

function TriangularPrismReceiver({ fill, offset }: { fill: number; offset: number }) {
  return <g>
    <path d="M470 145 L690 145 L580 200 Z" fill="#e7f4fc" fillOpacity=".55" />
    <path d="M470 145 L580 200 L580 425 L470 370 Z" fill="#b7e1f7" fillOpacity=".2" />
    <path d="M580 200 L690 145 L690 370 L580 425 Z" fill="#d2e9f7" fillOpacity=".22" />
    {fill > 0 && <g>
      <path d={`M470 ${145 + offset} L580 ${200 + offset} L580 425 L470 370 Z`} fill="#168de0" fillOpacity=".88" />
      <path d={`M580 ${200 + offset} L690 ${145 + offset} L690 370 L580 425 Z`} fill="#39b9f4" fillOpacity=".88" />
      <path d={`M470 ${145 + offset} L690 ${145 + offset} L580 ${200 + offset} Z`} fill="#83e2fa" fillOpacity=".95" stroke="#d6fbff" strokeWidth="2" />
    </g>}
    <path d="M470 145 L690 145 L580 200 Z M470 145 L470 370 L580 425 L690 370 L690 145 M580 200 L580 425" fill="none" stroke="#3586b7" strokeWidth="2.5" />
    <path d="M470 370 L690 370" fill="none" stroke="#3586b7" strokeDasharray="6 6" strokeWidth="1.5" />
  </g>
}

function SquareBoxReceiver({ fill, offset }: { fill: number; offset: number }) {
  return <g>
    <path d="M470 145 L655 145 L700 195 L515 195 Z" fill="#e7f4fc" fillOpacity=".55" />
    <path d="M470 145 L515 195 L515 420 L470 370 Z" fill="#b7e1f7" fillOpacity=".2" />
    <path d="M515 195 L700 195 L700 420 L515 420 Z" fill="#d2e9f7" fillOpacity=".22" />
    <path d="M700 195 L655 145 L655 370 L700 420 Z" fill="#b7e1f7" fillOpacity=".14" />
    {fill > 0 && <g>
      <path d={`M470 ${145 + offset} L515 ${195 + offset} L515 420 L470 370 Z`} fill="#168de0" fillOpacity=".85" />
      <path d={`M515 ${195 + offset} L700 ${195 + offset} L700 420 L515 420 Z`} fill="#39b9f4" fillOpacity=".9" />
      <path d={`M470 ${145 + offset} L655 ${145 + offset} L700 ${195 + offset} L515 ${195 + offset} Z`} fill="#83e2fa" fillOpacity=".95" stroke="#d6fbff" strokeWidth="2" />
    </g>}
    <path d="M470 145 L655 145 L700 195 L515 195 Z M470 145 L470 370 L515 420 L700 420 L700 195 M515 195 L515 420" fill="none" stroke="#3586b7" strokeWidth="2.5" />
    <path d="M470 370 L655 370 L700 420 M655 145 L655 370" fill="none" stroke="#3586b7" strokeDasharray="6 6" strokeWidth="1.5" />
  </g>
}

function CylinderReceiver({ fill, offset }: { fill: number; offset: number }) {
  const surfaceY = 165 + offset
  return <g>
    <path d="M470 165 L470 390 A110 40 0 0 0 690 390 L690 165 Z" fill="#d2e9f7" fillOpacity=".25" />
    {fill > 0 && <g>
      <path d={`M470 ${surfaceY} L470 390 A110 40 0 0 0 690 390 L690 ${surfaceY} Z`} fill="#168de0" fillOpacity=".88" />
      <ellipse cx="580" cy={surfaceY} rx="110" ry="40" fill="#39b9f4" fillOpacity=".9" stroke="#b9f2ff" strokeWidth="2" />
    </g>}
    <path d="M470 165 L470 390 M690 165 L690 390" fill="none" stroke="#3586b7" strokeWidth="2.5" />
    <ellipse cx="580" cy="165" rx="110" ry="40" fill="none" stroke="#3586b7" strokeWidth="2.5" />
    <path d="M470 390 A110 40 0 0 0 690 390" fill="none" stroke="#3586b7" strokeWidth="2.5" />
    <path d="M470 390 A110 40 0 0 1 690 390" fill="none" stroke="#3586b7" strokeDasharray="6 6" strokeWidth="1.5" />
  </g>
}
