'use client'

import dynamic from 'next/dynamic'
import { Component, useId, useMemo, useState, type ReactNode } from 'react'
import type { CoreLesson, GuidedExample } from '@/modules/curriculum/domain/lesson'
import { buildWorkedExampleGeometry } from '@/modules/learning/presentation/workedExampleGeometry'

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

function dimensionSummary(example: GuidedExample): string {
  return ['a', 'b', 'c']
    .flatMap((key) => typeof example.params[key] === 'number' ? [`${key} = ${example.params[key]}`] : [])
    .join(' · ')
}

export function WorkedExampleGeometry({ lesson, example }: { lesson: CoreLesson; example: GuidedExample }) {
  const model = useMemo(() => buildWorkedExampleGeometry(lesson, example), [example, lesson])
  const [selection, setSelection] = useState<{ id: string; type: 'vertex' | 'edge' | 'face' } | null>(null)
  const instanceId = useId().replaceAll(':', '')
  const containerId = `worked-example-${instanceId}-${example.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`
  const visibleGivenParams = example.givenParams.filter((key) => ['a', 'b', 'c', 'h', 'r', 'l'].includes(key))

  return (
    <figure className="student-example-geometry" aria-labelledby={`${containerId}-caption`}>
      <div className="student-example-geometry-canvas">
        <WorkedExampleGeometryBoundary
          key={example.id}
          fallback={<div className="student-example-geometry-fallback"><b>Chưa mở được mô hình 3D.</b><span>Em vẫn có thể dùng hình minh họa và dữ kiện bên dưới.</span></div>}
        >
          <Scene3D
            containerId={containerId}
            model={model}
            selectedObjectId={selection?.id ?? null}
            onObjectSelect={(id, type) => setSelection({ id, type })}
            unfoldProgress={0}
            showAxes={false}
            showGrid={false}
            showLabels
            showDimensions
            showFaces
            hiddenEdges
            autoFit
            givenParams={visibleGivenParams}
            params={example.params}
            unit={lesson.defaultSpec.params.unit ?? 'cm'}
            embedded
            background="transparent"
          />
        </WorkedExampleGeometryBoundary>
      </div>
      <figcaption id={`${containerId}-caption`}>
        <b>Mô hình 3D theo đúng dữ kiện ví dụ</b>
        <span>{dimensionSummary(example)}</span>
      </figcaption>
    </figure>
  )
}
