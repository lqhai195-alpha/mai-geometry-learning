'use client'

import { useEffect, useState } from 'react'
import { ExercisesViewer } from './ExercisesViewer'
import type { LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'

export function ExercisesViewerPage() {
  const [user, setUser] = useState<LearningUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => res.ok ? res.json() : { user: null })
      .then((data) => setUser(data.user ?? null))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))

    function onAuthChange(event: Event) {
      setUser((event as CustomEvent<LearningUser | null>).detail ?? null)
    }
    window.addEventListener('learning-auth-change', onAuthChange)
    return () => window.removeEventListener('learning-auth-change', onAuthChange)
  }, [])

  if (loading) {
    return (
      <div className="flex min-h-[80vh] items-center justify-center bg-slate-950 text-white">
        Đang tải...
      </div>
    )
  }

  return <ExercisesViewer user={user} />
}
