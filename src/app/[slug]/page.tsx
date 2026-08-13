import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { GeoAIStudio } from '@/components/geo-ai/GeoAIStudio'
import { isCoreLessonKey } from '@/modules/curriculum/domain/lesson'

export default async function ShapePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!isCoreLessonKey(slug)) notFound()

  return (
    <Suspense
      fallback={
        <div className="flex h-dvh items-center justify-center bg-slate-50 text-slate-800">
          Đang tải...
        </div>
      }
    >
      <GeoAIStudio />
    </Suspense>
  )
}
