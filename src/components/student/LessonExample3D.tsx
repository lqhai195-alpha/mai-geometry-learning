'use client'

import dynamic from 'next/dynamic'
import type { CoreLesson, GuidedExample } from '@/modules/curriculum/domain/lesson'

const RectangularPrismExample3D = dynamic(
  () => import('./RectangularPrismExample3D').then((module) => module.RectangularPrismExample3D),
  { ssr: false, loading: () => <div className="student-example-3d-loading">Đang tải mô hình 3D...</div> },
)

const WorkedExampleGeometry = dynamic(
  () => import('./WorkedExampleGeometry').then((module) => module.WorkedExampleGeometry),
  { ssr: false, loading: () => <div className="student-example-3d-loading">Đang tải mô hình 3D...</div> },
)

const IllustratedExample3D = dynamic(
  () => import('./IllustratedExample3D').then((module) => module.IllustratedExample3D),
  { ssr: false, loading: () => <div className="student-example-3d-loading">Đang tải mô hình 3D...</div> },
)

const illustratedExampleIds = new Set([
  'cube-example-fabric-box',
  'cube-example-storage-box',
  'triangular-prism-example-calendar',
  'sphere-example-football-22-volume',
])

/** Shared example viewer: source-aligned assets get their detailed renderer; all other shapes use the same educational 3D contract. */
export function LessonExample3D({ lesson, example }: { lesson: CoreLesson; example: GuidedExample }) {
  if (lesson.key === 'rectangular_prism') return <RectangularPrismExample3D example={example} />
  if (illustratedExampleIds.has(example.id)) return <IllustratedExample3D example={example} />
  return <WorkedExampleGeometry lesson={lesson} example={example} />
}
