import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { GeoAIStudio } from '@/components/geo-ai/GeoAIStudio'
import { LearningAuthGate } from '@/components/geo-ai/auth/LearningAuthGate'
import { areLegacyToolsEnabled } from '@/core/config/legacyTools'

export default function LegacyStudioPage() {
  if (!areLegacyToolsEnabled()) redirect('/dashboard')

  return (
    <Suspense fallback={<div className="auth-gate-shell auth-gate-loading"><span aria-hidden="true" /><p>Đang tải công cụ...</p></div>}>
      <LearningAuthGate>
        <GeoAIStudio />
      </LearningAuthGate>
    </Suspense>
  )
}
