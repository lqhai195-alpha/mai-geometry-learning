'use client'

import { useEffect, useRef } from 'react'

export function useActiveLessonNavScroll(activeSectionId: string) {
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const nav = navRef.current
    if (!nav) return

    const showActiveStep = () => {
      if (nav.scrollWidth <= nav.clientWidth) return
      const active = nav.querySelector<HTMLElement>('[aria-current="step"]')
      if (!active) return
      const navBounds = nav.getBoundingClientRect()
      const stepBounds = active.getBoundingClientRect()
      const inset = 12
      if (stepBounds.left < navBounds.left + inset) {
        nav.scrollLeft -= navBounds.left + inset - stepBounds.left
      } else if (stepBounds.right > navBounds.right - inset) {
        nav.scrollLeft += stepBounds.right - navBounds.right + inset
      }
    }

    showActiveStep()
    window.addEventListener('resize', showActiveStep)
    return () => window.removeEventListener('resize', showActiveStep)
  }, [activeSectionId])

  return navRef
}
