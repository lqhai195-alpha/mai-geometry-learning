'use client'

import dynamic from 'next/dynamic'
import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { CoreLesson } from '@/modules/curriculum/domain/lesson'
import type { CubeLessonSectionId } from '@/modules/curriculum/domain/cubeLessonJourney'
import type { Scene3DHandle } from '@/components/geo-ai/viewer/Scene3D'
import type { UnfoldMode } from '@/types/geo-ai'
import type { CubeNetId } from '@/modules/learning/presentation/cubeNetTemplate'
import { useStaticNarration } from '@/components/student/audio/useStaticNarration'
import { useColorTheme } from '@/components/theme/ColorThemeProvider'
import {
  displayLessonGeometryLabel,
  getLessonGeometryNarration,
} from '@/modules/learning/presentation/geometryNarrationRegistry'
import {
  createGeometryViewerAdapter,
  type GeometrySelection,
  type GeometryTargetType,
} from './viewerContract'
import { getInteractiveLessonProfile } from '@/modules/learning/presentation/interactiveLessonProfile'
import { buildCube } from '@/lib/geo-ai/geometry-engine/shapes/cube'
import { buildRectangularPrism } from '@/lib/geo-ai/geometry-engine/shapes/rectangularPrism'
import { SphereAreaComparison } from './SphereAreaComparison'

const Scene3D = dynamic(
  () => import('@/components/geo-ai/viewer/Scene3D').then((module) => ({ default: module.Scene3D })),
  {
    ssr: false,
    loading: () => <GeometryLoading />,
  },
)

class GeometryErrorBoundary extends Component<{
  children: ReactNode
  onError: () => void
  resetKey: number
}, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onError()
  }

  componentDidUpdate(previous: Readonly<{ resetKey: number }>) {
    if (previous.resetKey !== this.props.resetKey && this.state.failed) {
      // The retry button remounts the WebGL subtree after an initialization failure.
      // eslint-disable-next-line react/no-did-update-set-state
      this.setState({ failed: false })
    }
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

function GeometryLoading({ shapeName = 'hình khối' }: { shapeName?: string }) {
  return (
    <div className="student-viewer-loading" aria-live="polite">
      <span />
      <p>Đang dựng mô hình {shapeName}...</p>
    </div>
  )
}

function targetLabel(type: GeometryTargetType): string {
  if (type === 'vertex') return 'Đỉnh'
  if (type === 'edge') return 'Cạnh'
  return 'Mặt'
}

type GeometryLayer = 'faces' | 'edges' | 'vertices' | 'labels' | 'diagonals' | 'heights'

const DEFAULT_GEOMETRY_LAYERS: Record<GeometryLayer, boolean> = {
  faces: true,
  edges: true,
  vertices: true,
  labels: true,
  diagonals: true,
  heights: false,
}

const CUBOID_SPACE_DIAGONAL_IDS = ['AC1', 'BD1', 'CA1', 'DB1'] as const

function defaultLayersForLesson(lessonKey: CoreLesson['key']): Record<GeometryLayer, boolean> {
  return {
    ...DEFAULT_GEOMETRY_LAYERS,
    heights: ['pyramid', 'cylinder', 'cone', 'sphere'].includes(getInteractiveLessonProfile(lessonKey)?.family ?? ''),
  }
}

function sectionViewerState(
  sectionId: CubeLessonSectionId,
  formulaMode: 'area' | 'volume',
  experimentProgress: number,
  supportsLayerFill: boolean,
) {
  return {
    showLabels: true,
    showFaces: true,
    autoRotate: sectionId === 'explore',
    showCubeDiagonals: sectionId === 'explore',
    volumeUnitCubeProgress: supportsLayerFill && sectionId === 'formula-discovery' && formulaMode === 'volume'
      ? experimentProgress
      : null,
  }
}

export function CubeGeometryLab({
  lesson,
  sectionId,
  formulaMode,
  areaStage,
  experimentProgress,
  workshopFolded,
  workshopNetId,
}: {
  lesson: CoreLesson
  sectionId: CubeLessonSectionId
  formulaMode: 'area' | 'volume'
  areaStage: 'closed' | 'net' | 'strip'
  experimentProgress: number
  workshopFolded: boolean
  workshopNetId: CubeNetId
}) {
  const { visuals } = useColorTheme()
  const sceneRef = useRef<Scene3DHandle>(null)
  const adapter = useMemo(() => createGeometryViewerAdapter(lesson.geometry), [lesson.geometry])
  const [selection, setSelection] = useState<GeometrySelection | null>(null)
  const [unfoldMode, setUnfoldMode] = useState<UnfoldMode>('closed')
  const [unfoldProgress, setUnfoldProgress] = useState(0)
  const lastOpenMode = useRef<UnfoldMode>('full')
  const [webglState, setWebglState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [webglRetry, setWebglRetry] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [rotationPaused, setRotationPaused] = useState(false)
  const [hoveredObjectId, setHoveredObjectId] = useState<string | null>(null)
  const [layerPanelOpen, setLayerPanelOpen] = useState(false)
  const [layers, setLayers] = useState(() => defaultLayersForLesson(lesson.key))
  const [summaryTarget, setSummaryTarget] = useState<HTMLElement | null>(null)
  const narration = useStaticNarration()
  const profile = getInteractiveLessonProfile(lesson.key)
  const isRectangularPrismVolume = lesson.key === 'rectangular_prism' && sectionId === 'formula-discovery' && formulaMode === 'volume'
  const isCubeVolume = lesson.key === 'cube' && sectionId === 'formula-discovery' && formulaMode === 'volume'
  const isSphereArea = lesson.key === 'sphere' && sectionId === 'formula-discovery' && formulaMode === 'area'
  const viewerModel = useMemo(() => {
    if (isRectangularPrismVolume) {
      return buildRectangularPrism({
        ...lesson.geometry.spec,
        params: { ...lesson.geometry.spec.params, a: 5, b: 2, c: 4, unit: 'dm' },
      })
    }
    if (isCubeVolume) {
      return buildCube({
        ...lesson.geometry.spec,
        params: { ...lesson.geometry.spec.params, a: 4, unit: 'cm' },
      })
    }
    return lesson.geometry
  }, [isCubeVolume, isRectangularPrismVolume, lesson.geometry])
  const view = sectionViewerState(
    sectionId,
    formulaMode,
    experimentProgress,
    lesson.key === 'cube' || profile?.volumeVisualization === 'layer-fill',
  )
  const renderedUnfoldMode = unfoldMode === 'closed' && unfoldProgress > 0
    ? lastOpenMode.current
    : unfoldMode
  const getNarration = useCallback((id: string, type: GeometryTargetType) => {
    return getLessonGeometryNarration(lesson.key, id, type)
  }, [lesson.key])

  useEffect(() => {
    if (sectionId === 'formula-discovery' && formulaMode === 'area') {
      setUnfoldMode(areaStage === 'closed' ? 'closed' : areaStage === 'net' ? 'full' : 'strip')
      return
    }
    if (sectionId === 'formula-discovery' && formulaMode === 'volume') {
      setUnfoldMode('closed')
      return
    }
    if (sectionId === 'basic-build' || sectionId === 'workshop') {
      setUnfoldMode(workshopFolded ? 'closed' : 'full')
      return
    }
    setUnfoldMode('closed')
  }, [areaStage, formulaMode, sectionId, workshopFolded])

  useEffect(() => {
    if (unfoldMode !== 'closed') lastOpenMode.current = unfoldMode
  }, [unfoldMode])

  useEffect(() => adapter.subscribe(setSelection), [adapter])

  useEffect(() => {
    if (sectionId !== 'explore') {
      setSummaryTarget(null)
      return
    }

    const targetId = `student-geometry-summary-slot-${lesson.key}`
    let frame = 0
    const syncTarget = () => setSummaryTarget(document.getElementById(targetId))

    syncTarget()
    frame = window.requestAnimationFrame(syncTarget)
    return () => window.cancelAnimationFrame(frame)
  }, [lesson.key, sectionId])

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setReducedMotion(query.matches)
    updatePreference()
    query.addEventListener('change', updatePreference)
    return () => query.removeEventListener('change', updatePreference)
  }, [])

  useEffect(() => {
    const probe = document.createElement('canvas')
    const supported = !!window.WebGLRenderingContext
      && !!(probe.getContext('webgl2') || probe.getContext('webgl'))
    if (!supported) setWebglState('error')
  }, [webglRetry])

  useEffect(() => {
    const viewer = document.querySelector<HTMLElement>('.student-viewer-canvas')
    viewer?.setAttribute('data-reduced-motion', reducedMotion ? 'true' : 'false')
    return () => viewer?.removeAttribute('data-reduced-motion')
  }, [reducedMotion])

  useEffect(() => {
    const target = unfoldMode === 'closed' ? 0 : 1
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) {
      setUnfoldProgress(target)
      return
    }
    const from = unfoldProgress
    const startedAt = performance.now()
    let frame = 0
    function animate(time: number) {
      const amount = Math.min(1, (time - startedAt) / 700)
      setUnfoldProgress(from + (target - from) * amount)
      if (amount < 1) frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
    // `from` is a transition snapshot and must not restart on every animation frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unfoldMode])

  const handleSelection = useCallback((id: string, type: GeometryTargetType) => {
    const auxiliaryEdge = lesson.geometry.edges.some((edge) => edge.id === id && edge.type !== 'base' && edge.type !== 'lateral')
    const specialPoint = lesson.geometry.specialPoints.some((point) => point.id === id)
    if (auxiliaryEdge || specialPoint) {
      setLayers((current) => ({ ...current, heights: true }))
    }
    adapter.highlight({ id, type })
    const entry = getNarration(id, type)
    if (entry) void narration.play(entry.audioSrc)
  }, [adapter, getNarration, lesson.geometry.edges, lesson.geometry.specialPoints, narration])

  const reset = useCallback(() => {
    narration.stop()
    adapter.reset()
    setUnfoldMode('closed')
    setRotationPaused(false)
    setHoveredObjectId(null)
    setLayers(defaultLayersForLesson(lesson.key))
    sceneRef.current?.resetToDefaultView(lesson.geometry)
  }, [adapter, lesson.geometry, lesson.key, narration])

  const semanticState = adapter.describeState()
  const isCuboid = lesson.geometry.spec.shape === 'cube' || lesson.geometry.spec.shape === 'rectangular_prism'
  const isStandingPrism = lesson.geometry.spec.shape === 'triangular_prism' || lesson.geometry.spec.shape === 'quadrilateral_prism'
  const cuboidDiagonalIds = isCuboid
    ? CUBOID_SPACE_DIAGONAL_IDS.filter((id) => lesson.geometry.vertices[id[0]!] && lesson.geometry.vertices[id.slice(1)])
    : []
  const selectedIsSpaceDiagonal = Boolean(selection && cuboidDiagonalIds.includes(selection.id as (typeof CUBOID_SPACE_DIAGONAL_IDS)[number]))
  const selectedNarration = selection ? getNarration(selection.id, selection.type) : null
  const selectedFallbackText = selectedIsSpaceDiagonal
    ? 'Đường chéo không gian nối hai đỉnh đối diện và đi qua bên trong hình hộp chữ nhật.'
    : selection
    ? lesson.objects
      .flatMap((group) => group.items)
      .find((item) => item.split(' — ')[0]?.replaceAll("'", '1') === selection.id)
      ?.split(' — ')[1] ?? null
    : null
  const selectedTargetLabel = selectedIsSpaceDiagonal
    ? 'Đường chéo'
    : selection?.type === 'edge' && semanticState.auxiliaryEdges.includes(selection.id)
    ? 'Đường'
    : selection?.type === 'vertex' && semanticState.specialPoints.includes(selection.id)
      ? 'Điểm'
      : selection ? targetLabel(selection.type) : ''
  const selectedLabel = selection
    ? `${selectedTargetLabel} ${selectedNarration?.displayLabel ?? displayLessonGeometryLabel(lesson.key, selection.id)}`
    : 'Chưa chọn thành phần'
  const isCylinder = lesson.geometry.spec.shape === 'cylinder'
  const isCone = lesson.geometry.spec.shape === 'cone'
  const isSphere = lesson.geometry.spec.shape === 'sphere'
  const isCurvedWithReferences = isCylinder || isCone || isSphere
  const isCurvedUnfoldable = isCylinder || isCone
  const layerOptions: ReadonlyArray<readonly [GeometryLayer, string]> = isCurvedWithReferences
    ? [
        ['faces', 'Mặt'],
        ['labels', 'Ký hiệu'],
        ['heights', profile?.auxiliaryLayerLabel ?? 'Tâm và kích thước'],
      ]
    : [
        ['faces', 'Mặt'],
        ['edges', 'Cạnh'],
        ['vertices', 'Đỉnh'],
        ['labels', 'Ký hiệu'],
        ['diagonals', 'Đường chéo'],
        ['heights', 'Đường cao'],
      ]

  const geometrySummary = (
    <aside className="student-geometry-summary">
      <div aria-live="polite" aria-atomic="true">
        <span>Đang chọn:</span>
        <strong>{selectedLabel}</strong>
        <p className="student-geometry-narration">
          {selectedNarration?.displayText ?? selectedFallbackText ?? 'Chạm vào mô hình hoặc dùng danh sách dưới đây để đọc giải thích.'}
        </p>
        {narration.enabled && narration.playbackState === 'loading' && (
          <small className="student-audio-status">Đang chuẩn bị lời đọc...</small>
        )}
        {narration.enabled && narration.playbackState === 'unavailable' && (
          <small className="student-audio-status" role="status">Chưa phát được âm thanh. Em vẫn có thể đọc phần giải thích phía trên.</small>
        )}
      </div>
      <div className="student-geometry-groups">
        {([
          ['Đỉnh', 'vertex', semanticState.vertices],
          ['Cạnh', 'edge', semanticState.edges],
          ['Đường chéo', 'edge', cuboidDiagonalIds],
          ['Mặt', 'face', semanticState.faces],
          ['Điểm đặc biệt', 'vertex', semanticState.specialPoints],
          ['Đường đặc biệt', 'edge', semanticState.auxiliaryEdges],
        ] as const).filter(([, , items]) => items.length > 0).map(([label, type, items]) => {
          const accessibleTarget = label === 'Điểm đặc biệt'
            ? 'điểm'
            : label === 'Đường đặc biệt' ? 'đường' : label === 'Đường chéo' ? 'đường chéo' : targetLabel(type).toLowerCase()
          return <section key={`${label}-${type}`}>
            <h3>{label} <span>({items.length})</span></h3>
            <div>
              {items.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selection?.id === id && selection.type === type}
                  aria-label={`Chọn ${accessibleTarget} ${displayLessonGeometryLabel(lesson.key, id)} và đọc giải thích`}
                  onClick={() => handleSelection(id, type)}
                  onPointerEnter={() => setHoveredObjectId(id)}
                  onPointerLeave={() => setHoveredObjectId(null)}
                >
                  {displayLessonGeometryLabel(lesson.key, id)}
                </button>
              ))}
            </div>
          </section>
        })}
      </div>
    </aside>
  )

  return (
    <section className={`student-geometry-lab ${sectionId === 'formula-memory' ? 'is-memory' : ''}`} aria-label={`Phòng thí nghiệm ${lesson.title.toLowerCase()}`}>
      <div className={`student-viewer-stage ${layerPanelOpen ? 'is-layer-open' : ''}`}>
        <div className="student-viewer-caption">
          <span>{isSphereArea ? 'so sánh diện tích' : 'mô hình tương tác'}</span>
          <b>{isSphereArea ? 'Mặt cầu R · Hình tròn 2R'
              : unfoldMode === 'full' && (isCuboid || isStandingPrism || isCurvedUnfoldable)
              ? 'Hình khai triển'
              : unfoldMode === 'strip'
                ? isCylinder ? 'Hình chữ nhật triển khai' : isCone ? 'Hình quạt triển khai' : isStandingPrism && lesson.geometry.spec.shape === 'triangular_prism' ? 'Dải ba mặt bên' : 'Dải bốn mặt bên'
                : 'Không gian 3D'}</b>
        </div>

        <div className="student-viewer-canvas" aria-hidden={isSphereArea ? undefined : webglState === 'error'}>
          {isSphereArea ? <SphereAreaComparison /> : webglState !== 'error' && (
            <GeometryErrorBoundary
              resetKey={webglRetry}
              onError={() => setWebglState('error')}
            >
              <Scene3D
                key={webglRetry}
                ref={sceneRef}
                model={viewerModel}
                selectedObjectId={selection?.id ?? null}
                hoveredObjectId={hoveredObjectId}
                onObjectSelect={handleSelection}
                onObjectHover={setHoveredObjectId}
                unfoldMode={renderedUnfoldMode}
                unfoldNetId={workshopNetId}
                unfoldProgress={unfoldProgress}
                showAxes={false}
                showGrid={false}
                allowFullOrbit
                showLabels={view.showLabels && layers.labels && (layers.vertices || layers.heights)}
                showDimensions={sectionId === 'formula-memory'}
                showFaces={view.showFaces && layers.faces}
                hiddenEdges={layers.edges}
                stepVisibility={{
                  vertices: [
                    ...(layers.vertices ? semanticState.vertices : []),
                    ...(layers.heights ? semanticState.specialPoints : []),
                  ],
                  edges: [
                    ...(layers.edges ? semanticState.edges : []),
                    ...(layers.heights ? semanticState.auxiliaryEdges : []),
                  ],
                  faces: layers.faces ? lesson.geometry.faces.map((face) => face.id) : [],
                }}
                autoRotate={view.autoRotate && !reducedMotion && !rotationPaused}
                autoFit
                volumeUnitCubeProgress={view.volumeUnitCubeProgress}
                formulaFaceLabels={sectionId === 'formula-discovery' && formulaMode === 'area' ? 'lateral' : null}
                showCubeDiagonals={view.showCubeDiagonals && layers.diagonals}
                showCubeHeights={layers.heights}
                waterLevel={profile?.volumeVisualization === 'continuous-fill' && sectionId === 'formula-discovery' && formulaMode === 'volume' ? experimentProgress : 0}
                unit={isRectangularPrismVolume ? 'dm' : lesson.defaultSpec.params.unit ?? 'cm'}
                embedded
                background="transparent"
                accentColor={visuals.viewerAccent}
                onCreated={() => setWebglState('ready')}
                onError={() => setWebglState('error')}
              />
            </GeometryErrorBoundary>
          )}
          {!isSphereArea && webglState === 'error' && (
            <div className="student-viewer-error" role="alert">
              <b>Thiết bị chưa mở được mô hình 3D.</b>
              <p>Em vẫn có thể học bằng bản mô tả hình học phía dưới.</p>
              <button type="button" onClick={() => {
                setWebglState('loading')
                setWebglRetry((value) => value + 1)
              }}>Thử tải lại 3D</button>
            </div>
          )}
        </div>

        {!isSphereArea && <div className="student-viewer-actions" aria-label="Điều khiển mô hình">
          <button
            type="button"
            aria-pressed={narration.enabled}
            onClick={() => narration.toggle(selectedNarration?.audioSrc)}
          >Âm thanh: {narration.enabled ? 'Bật' : 'Tắt'}</button>
          {view.autoRotate && !reducedMotion && (
            <button
              type="button"
              aria-label={rotationPaused ? 'Tiếp tục tự xoay mô hình' : 'Dừng tự xoay mô hình'}
              aria-pressed={!rotationPaused}
              onClick={() => setRotationPaused((value) => !value)}
            >Xoay</button>
          )}
          <button
            type="button"
            className="student-layer-trigger"
            aria-expanded={layerPanelOpen}
            aria-controls="student-layer-panel"
            onClick={() => setLayerPanelOpen((value) => !value)}
          >Hiển thị</button>
        </div>}
        {!isSphereArea && layerPanelOpen && (
          <div id="student-layer-panel" className="student-layer-panel" role="group" aria-label="Bật tắt thành phần hình học">
            <header><span>Tập trung quan sát</span><button type="button" onClick={() => setLayerPanelOpen(false)} aria-label="Đóng bộ lọc hiển thị">×</button></header>
            {(isCuboid || isCurvedUnfoldable) && (
              <div className="student-layer-modes" role="group" aria-label="Khai triển mô hình">
                <span>Khai triển</span>
                <div>
                  <button type="button" aria-pressed={unfoldMode === 'full'} onClick={() => setUnfoldMode((value) => value === 'full' ? 'closed' : 'full')}>Trải hình</button>
                </div>
              </div>
            )}
            <div>
              {layerOptions.map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={layers[key]}
                  onClick={() => setLayers((current) => ({ ...current, [key]: !current[key] }))}
                ><span aria-hidden="true">{layers[key] ? '✓' : ''}</span>{label}</button>
              ))}
            </div>
            <footer><button type="button" onClick={reset}>Đặt lại mô hình</button></footer>
          </div>
        )}
      </div>

      {sectionId === 'explore' && (summaryTarget
        ? createPortal(geometrySummary, summaryTarget)
        : geometrySummary)}
      {sectionId === 'formula-memory' && geometrySummary}
    </section>
  )
}
