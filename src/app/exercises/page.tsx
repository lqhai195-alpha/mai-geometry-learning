import type { Metadata } from 'next'
import { Suspense } from 'react'
import { GeoAIHeader } from '@/components/geo-ai/layout/GeoAIHeader'
import { ExercisesViewerPage } from '@/components/geo-ai/educational/ExercisesViewerPage'

export const runtime = 'nodejs'

export const metadata: Metadata = {
  title: 'Kho Bài Tập - Toán Học Thông Minh',
  robots: { index: false, follow: false },
}

export default function ExercisesPage() {
  return (
    <>
      <GeoAIHeader />
      <Suspense
        fallback={
          <div className="flex min-h-[80vh] items-center justify-center bg-slate-50 text-slate-800">
            Đang tải kho bài tập...
          </div>
        }
      >
        <ExercisesViewerPage />
      </Suspense>
    </>
  )
}
