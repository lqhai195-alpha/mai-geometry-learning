'use client'

import dynamic from 'next/dynamic'
import { Component, useId, useMemo, useState, type ReactNode } from 'react'
import type { CoreLesson, GuidedExample } from '@/modules/curriculum/domain/lesson'
import { buildWorkedExampleGeometry, workedExampleGeometrySpec } from '@/modules/learning/presentation/workedExampleGeometry'

const Scene3D = dynamic(
  () => import('@/components/geo-ai/viewer/Scene3D').then((module) => ({ default: module.Scene3D })),
  {
    ssr: false,
    loading: () => (
      <div className="student-example-geometry-fallback" aria-live="polite">
        <b>Đang dựng mô hình 3D...</b>
        <span>Hình sẽ xuất hiện sau khi dữ liệu được chuẩn bị.</span>
      </div>
    ),
  },
)

class WorkedExampleGeometryBoundary extends Component<{
  children: ReactNode
  fallback: ReactNode
}, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

export function WorkedExampleGeometry({ lesson, example }: { lesson: CoreLesson; example: GuidedExample }) {
  const spec = useMemo(() => workedExampleGeometrySpec(lesson, example), [example, lesson])
  const model = useMemo(() => buildWorkedExampleGeometry(lesson, example), [example, lesson])
  const numericParams = useMemo(
    () => Object.fromEntries(Object.entries(spec.params).filter(([, value]) => typeof value === 'number')) as Record<string, number>,
    [spec.params],
  )
  const [selection, setSelection] = useState<{ id: string; type: 'vertex' | 'edge' | 'face' } | null>(null)
  const instanceId = useId().replaceAll(':', '')
  const containerId = `worked-example-${instanceId}-${example.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`
  const visibleGivenParams = example.givenParams.filter((key) => numericParams[key] !== undefined)
  const fallback = <div className="student-example-geometry-fallback">
    {example.visualAsset && <img src={example.visualAsset} alt={`Hình minh họa cho ${example.title}`} />}
    <b>Chưa mở được mô hình 3D.</b>
  </div>

  return (
    <figure className="student-example-3d" aria-label="Mô hình 3D tương tác">
      <div className="student-example-3d-canvas">
        <WorkedExampleGeometryBoundary
          key={example.id}
          fallback={fallback}
        >
          <Scene3D
            containerId={containerId}
            model={model}
            selectedObjectId={selection?.id ?? null}
            onObjectSelect={(id, type) => setSelection({ id, type })}
            unfoldProgress={0}
            showAxes={false}
            showGrid={false}
            allowFullOrbit
            showLabels={lesson.key !== 'sphere'}
            showDimensions
            dimensionValues
            showFaces
            hiddenEdges
            autoFit
            givenParams={visibleGivenParams}
            params={numericParams}
            unit={spec.params.unit ?? 'cm'}
            embedded
            examplePresentation
            background="transparent"
          />
        </WorkedExampleGeometryBoundary>
      </div>
    </figure>
  )
}
