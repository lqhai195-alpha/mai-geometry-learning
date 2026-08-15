import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { AdminShapesClient } from '@/components/admin/AdminShapesClient'
import { areLegacyToolsEnabled } from '@/core/config/legacyTools'

export const runtime = 'nodejs'

export const metadata: Metadata = {
  title: 'Quản trị thư viện hình học',
  robots: { index: false, follow: false },
}

export default function AdminPage() {
  if (!areLegacyToolsEnabled()) redirect('/management')

  return (
    <Suspense
      fallback={
        <div className="auth-gate-shell auth-gate-loading"><span aria-hidden="true" /><p>Đang tải thư viện quản trị...</p></div>
      }
    >
      <AdminShapesClient />
    </Suspense>
  )
}
