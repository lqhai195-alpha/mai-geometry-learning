import { describe, expect, it } from 'vitest'
import { isMobileViewport, UI_BREAKPOINTS } from './uiBreakpoints'

describe('UI breakpoints', () => {
  it('uses one shared mobile threshold for interactive scenes', () => {
    expect(isMobileViewport(UI_BREAKPOINTS.mobile - 1)).toBe(true)
    expect(isMobileViewport(UI_BREAKPOINTS.mobile)).toBe(false)
  })
})
