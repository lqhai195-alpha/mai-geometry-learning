const ALLOWED_APP_PATHS = ['/dashboard', '/learn', '/change-password', '/management'] as const

function isAllowedPathname(pathname: string): boolean {
  return ALLOWED_APP_PATHS.some((root) => pathname === root || pathname.startsWith(`${root}/`))
}

/** Accept only learning routes hosted by this application. */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return null

  try {
    const parsed = new URL(value, 'https://geometry.local')
    if (parsed.origin !== 'https://geometry.local') return null
    if (!isAllowedPathname(parsed.pathname)) return null
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return null
  }
}
