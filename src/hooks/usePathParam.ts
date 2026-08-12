'use client'

import { useCallback } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

/**
 * Read + write the first path segment as a param.
 * Navigates between `/` (null) and `/<value>` without scroll.
 */
export function usePathParam(): readonly [string | null, (value: string | null) => void] {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const query = searchParams.toString()

  // Extract slug from /<slug>; root path returns null
  const value = pathname === '/' ? null : pathname.slice(1) || null

  const setValue = useCallback(
    (next: string | null) => {
      if (next) {
        router.push(`/${next}${query ? `?${query}` : ''}`, { scroll: false })
      } else {
        router.replace(`/${query ? `?${query}` : ''}`, { scroll: false })
      }
    },
    [query, router],
  )

  return [value, setValue] as const
}
