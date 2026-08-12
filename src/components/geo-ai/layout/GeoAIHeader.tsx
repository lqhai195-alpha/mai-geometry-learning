'use client'

import { useEffect, useState } from 'react'
import { AuthRolePanel, type LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'

export function GeoAIHeader() {
  const [user, setUser] = useState<LearningUser | null>(null)
  const [open, setOpen] = useState(false)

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

  return (
    <header className="geo-header flex h-14 items-center justify-between gap-1 border-b border-slate-200 bg-white px-2 sm:px-4">
      <a
        href="/"
        className="flex items-center gap-3 rounded-md transition-opacity hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
      >
        <div className="text-cyan-500 text-lg leading-none sm:text-xl">▲</div>
        <div className="flex flex-col">
          <span className="brand-title whitespace-nowrap text-[11px] font-bold tracking-tight text-slate-800 leading-tight sm:text-sm">
            <span className="sm:hidden">Toán</span>
            <span className="hidden sm:inline">Toán Học Thông Minh</span>
          </span>
          <span className="brand-subtitle hidden text-xs text-slate-400 leading-tight sm:inline">Hình học 3D tương tác</span>
        </div>
      </a>
      <nav className="flex items-center gap-1 sm:gap-3">
        <a
          href="/learn"
          className="whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:px-3 sm:text-sm"
        >
          Bài học
        </a>
        <a
          href="/dashboard"
          className="whitespace-nowrap rounded-md px-2 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 sm:px-3 sm:text-sm"
        >
          <span className="sm:hidden">Tổng</span><span className="hidden sm:inline">Tổng quan</span>
        </a>
        {user && (user.role === 'teacher' || user.role === 'admin') && (
          <a
            href="/exercises"
            className="rounded-md bg-emerald-700 px-4 py-1.5 text-sm font-medium text-white transition-colors hover:bg-emerald-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            📚 Kho Bài Tập
          </a>
        )}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="learning-auth-panel"
            className="whitespace-nowrap rounded-md bg-cyan-800 px-2 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-cyan-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 sm:px-4 sm:text-sm"
          >
            {user ? (user.role === 'admin' ? 'Admin' : user.role === 'teacher' ? 'Teacher' : 'Student') : 'Đăng Nhập'}
          </button>
          {open && (
            <div
              id="learning-auth-panel"
              role="dialog"
              aria-label="Tài khoản học tập"
              className="absolute right-0 top-11 z-50 w-[min(calc(100vw-1rem),20rem)] rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl"
            >
              <AuthRolePanel
                user={user}
                onUserChange={(nextUser) => {
                  setUser(nextUser)
                  if (nextUser) setOpen(false)
                }}
              />
            </div>
          )}
        </div>
      </nav>
    </header>
  )
}
