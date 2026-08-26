import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { GeoAIHeader } from '@/components/geo-ai/layout/GeoAIHeader'
import { ExercisesViewerPage } from '@/components/geo-ai/educational/ExercisesViewerPage'
import { areLegacyToolsEnabled } from '@/core/config/legacyTools'

export const runtime = 'nodejs'

export const metadata: Metadata = {
  title: 'Kho bài tập - Hình khối trong thực tiễn',
  robots: { index: false, follow: false },
}

export default function ExercisesPage() {
  if (!areLegacyToolsEnabled()) redirect('/dashboard')

  return (
    <>
      <GeoAIHeader />
      <Suspense
        fallback={
          <div className="exercise-library-loading page"><span aria-hidden="true" /><p>Đang tải kho bài tập...</p></div>
        }
      >
        <ExercisesViewerPage />
      </Suspense>
    </>
  )
}
