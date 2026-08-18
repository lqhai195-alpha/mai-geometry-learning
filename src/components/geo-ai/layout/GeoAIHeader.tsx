'use client'

import { useEffect, useRef, useState } from 'react'
import { AuthRolePanel, type LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import { GeometryBrandMark } from '@/components/brand/GeometryBrandMark'
import { StudentLearningRecordProvider } from '@/components/learning/StudentLearningRecordTrigger'

export function GeoAIHeader() {
  const [user, setUser] = useState<LearningUser | null>(null)
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => res.ok ? res.json() : { user: null })
      .then((data) => setUser(data.user ?? null))
      .catch(() => setUser(null))

    function onAuthChange(event: Event) {
      setUser((event as CustomEvent<LearningUser | null>).detail ?? null)
    }
    window.addEventListener('learning-auth-change', onAuthChange)
    return () => window.removeEventListener('learning-auth-change', onAuthChange)
  }, [])

  useEffect(() => {
    if (!open) return
    function closeOnPointer(event: PointerEvent) {
      if (!panelRef.current?.contains(event.target as Node)) setOpen(false)
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnPointer)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnPointer)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <StudentLearningRecordProvider studentName={user?.role === 'student' ? user.name : null}>
      <header className="student-header geo-header">
        <a href="/" className="student-brand" aria-label="Hình học 3D - trang chủ">
          <GeometryBrandMark className="student-brand-mark" />
          <span><b>Hình học 3D</b><small>phòng thí nghiệm hình học</small></span>
        </a>
        <nav className="student-nav" aria-label="Điều hướng chính">
          <a href="/learn">Bài học</a>
          <a href="/dashboard">Tổng quan</a>
          {user && (user.role === 'teacher' || user.role === 'admin') && <a href="/management?section=question-bank">Kho bài tập</a>}
        </nav>
        <div className="student-account" ref={panelRef}>
          <button type="button" className="student-account-button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="learning-auth-panel">
            <span aria-hidden="true">{user?.name.trim().slice(0, 1).toUpperCase() || '?'}</span>
            <b>{user?.name || 'Đăng nhập'}</b>
          </button>
          {open && <div id="learning-auth-panel" className="student-account-panel" role="dialog" aria-label="Tài khoản học tập">
            <AuthRolePanel
              user={user}
              onUserChange={(nextUser) => { setUser(nextUser); if (nextUser) setOpen(false) }}
              onOpenLearningRecord={() => setOpen(false)}
            />
          </div>}
        </div>
      </header>
    </StudentLearningRecordProvider>
  )
}
