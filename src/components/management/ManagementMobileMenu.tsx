'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'

export function ManagementMobileMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()

  useEffect(() => { setOpen(false) }, [pathname])

  useEffect(() => {
    if (!open) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [open])

  return (
    <div className="management-mobile-menu">
      <button type="button" className="management-mobile-menu-trigger" aria-expanded={open} aria-controls="management-mobile-drawer" onClick={() => setOpen((value) => !value)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14" /></svg>
        <span>Menu</span>
      </button>
      {open && <>
        <button type="button" className="management-mobile-menu-backdrop" aria-label="Đóng menu quản lý" onClick={() => setOpen(false)} />
        <div id="management-mobile-drawer" className="management-mobile-drawer" onClick={(event) => {
          if ((event.target as HTMLElement).closest('a')) setOpen(false)
        }}>
          {children}
        </div>
      </>}
    </div>
  )
}
