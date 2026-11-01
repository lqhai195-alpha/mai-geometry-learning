'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'

export function ManagementMobileMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const drawerRef = useRef<HTMLDivElement>(null)
  const pathname = usePathname()

  useEffect(() => { setOpen(false) }, [pathname])

  useEffect(() => {
    if (!open) return
    const drawer = drawerRef.current
    const background = document.querySelectorAll<HTMLElement>('.management-content, .management-mobile-bottom-nav, .management-mobile-header > a')
    const previouslyInert = [...background].map((element) => element.inert)
    const previousOverflow = document.body.style.overflow
    background.forEach((element) => { element.inert = true })
    document.body.style.overflow = 'hidden'
    drawer?.querySelector<HTMLElement>('a')?.focus()

    const keepFocusInDrawer = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
        return
      }
      if (event.key !== 'Tab' || !drawer) return
      const links = [...drawer.querySelectorAll<HTMLElement>('a[href]')]
      const first = links[0]
      const last = links.at(-1)
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      } else if (!drawer.contains(document.activeElement)) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', keepFocusInDrawer)
    return () => {
      document.removeEventListener('keydown', keepFocusInDrawer)
      background.forEach((element, index) => { element.inert = previouslyInert[index] ?? false })
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  function closeMenu() {
    setOpen(false)
    triggerRef.current?.focus()
  }

  return (
    <div className="management-mobile-menu">
      <button ref={triggerRef} type="button" className="management-mobile-menu-trigger" aria-expanded={open} aria-controls="management-mobile-drawer" onClick={() => setOpen((value) => !value)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14" /></svg>
        <span>Menu</span>
      </button>
      {open && <>
        <button type="button" className="management-mobile-menu-backdrop" aria-label="Đóng menu quản lý" onClick={closeMenu} />
        <div ref={drawerRef} id="management-mobile-drawer" className="management-mobile-drawer" role="dialog" aria-modal="true" aria-label="Điều hướng quản lý" onClick={(event) => {
          if ((event.target as HTMLElement).closest('a')) setOpen(false)
        }}>
          {children}
        </div>
      </>}
    </div>
  )
}
