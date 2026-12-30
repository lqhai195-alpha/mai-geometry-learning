'use client'

import dynamic from 'next/dynamic'
import { useId, useMemo } from 'react'
import { GeometryEngine } from '@/lib/geo-ai/geometry-engine'
import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'
import type { GeometrySpec } from '@/types/geo-ai'

const Scene3D = dynamic(
  () => import('@/components/geo-ai/viewer/Scene3D').then((module) => ({ default: module.Scene3D })),
  { ssr: false },
)

// These are the same neutral proportions used by the first construction step.
// Keeping one model source makes every homepage card use the lesson viewer's
// actual 3D geometry instead of a separate set of hand-drawn approximations.
const PREVIEW_PARAMS: Record<CoreLessonKey, Record<string, number>> = {
  cube: { a: 1 },
  rectangular_prism: { a: 4, b: 3, c: 2 },
  triangular_prism: { a: 1, h: 2 },
  quadrilateral_prism: { a: 6, b: 4, c: 3.5, d: 4, h: 5 },
  triangular_pyramid: { a: 1, h: 1 },
  square_pyramid: { a: 1, h: 1 },
  cylinder: { r: 1, h: 2 },
  cone: { r: 1, h: 2 },
  sphere: { r: 1 },
}

export function LessonShapePreview3D({ lessonKey }: { lessonKey: CoreLessonKey }) {
  const instanceId = useId().replaceAll(':', '')
  const model = useMemo(() => {
    const spec: GeometrySpec = {
      shape: lessonKey,
      vertices: [],
      params: PREVIEW_PARAMS[lessonKey],
      conditions: [],
    }
    return GeometryEngine.build(spec)
  }, [lessonKey])

  return (
    <div className="learning-shape-preview-3d" id={`lesson-shape-preview-${instanceId}`} aria-hidden="true">
      <Scene3D
        containerId={`lesson-shape-preview-${instanceId}`}
        model={model}
        selectedObjectId={null}
        onObjectSelect={() => {}}
        unfoldProgress={0}
        showAxes={false}
        showGrid={false}
        allowFullOrbit={false}
        showLabels={false}
        showDimensions={false}
        showFaces
        hiddenEdges
        autoFit
        embedded
        examplePresentation
        background="transparent"
      />
    </div>
  )
}
