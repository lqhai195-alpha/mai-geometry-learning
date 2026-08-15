'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { GeometryBrandMark } from '@/components/brand/GeometryBrandMark'
import { AuthRolePanel, type LearningUser } from './AuthRolePanel'

const PREVIEW_MODE = process.env.NEXT_PUBLIC_APP_MODE === 'preview'

export function LearningAuthGate({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<LearningUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (PREVIEW_MODE) {
      setLoading(false)
      return
    }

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

  if (PREVIEW_MODE) return <>{children}</>

  if (loading) {
    return (
      <div className="auth-gate-shell auth-gate-loading">
        <span aria-hidden="true" />
        <p>Đang kiểm tra đăng nhập...</p>
      </div>
    )
  }

  if (!user) {
    return (
      <main id="main-content" className="auth-gate-shell">
        <section className="auth-gate-card">
          <a href="/" className="student-brand auth-gate-brand">
            <GeometryBrandMark className="student-brand-mark" />
            <span><b>Hình học 3D</b><small>phòng thí nghiệm hình học</small></span>
          </a>
          <div className="auth-gate-heading">
            <span>Công cụ hình học 3D</span>
            <h1>Tiếp tục hành trình học.</h1>
            <p>Đăng nhập để mở phòng thực hành, lưu tiến trình và quay lại đúng bài em đang học.</p>
          </div>
          <AuthRolePanel user={null} onUserChange={setUser} />
        </section>
      </main>
    )
  }

  return <>{children}</>
}
