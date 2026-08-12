import { Suspense } from 'react'
import { GeoAIStudio } from '@/components/geo-ai/GeoAIStudio'
import { LearningAuthGate } from '@/components/geo-ai/auth/LearningAuthGate'
import { redirect } from 'next/navigation'

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ learn?: string }>
}) {
  const { learn } = await searchParams
  if (learn !== '1') redirect('/dashboard')
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh items-center justify-center bg-slate-50 text-slate-800">
          Đang tải...
        </div>
      }
    >
      <LearningAuthGate>
        <GeoAIStudio />
      </LearningAuthGate>
    </Suspense>
  )
}
