import { Suspense } from 'react'
import { GeoAIStudio } from '@/components/geo-ai/GeoAIStudio'

export default function ShapePage() {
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
