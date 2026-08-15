// Keep these values aligned with the responsive contracts in globals.css.
export const UI_BREAKPOINTS = {
  compact: 600,
  mobile: 768,
  tablet: 900,
} as const

export function isMobileViewport(width: number) {
  return width < UI_BREAKPOINTS.mobile
}
