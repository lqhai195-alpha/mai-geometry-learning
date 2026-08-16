import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { COLOR_THEMES, parseColorTheme } from './colorTheme'

describe('parseColorTheme', () => {
  it('accepts supported themes', () => {
    for (const themeId of Object.keys(COLOR_THEMES)) {
      expect(parseColorTheme(themeId)).toBe(themeId)
    }
  })

  it('falls back to the academic blue theme', () => {
    expect(parseColorTheme(undefined)).toBe('blue')
    expect(parseColorTheme('legacy-yellow')).toBe('blue')
    expect(parseColorTheme('toString')).toBe('blue')
  })

  it('provides the same visual recipe for every theme', () => {
    for (const theme of Object.values(COLOR_THEMES)) {
      expect(theme.visuals).toEqual({
        viewerAccent: expect.stringMatching(/^#[0-9a-f]{6}$/i),
        ambientStroke: expect.stringMatching(/^rgba\(/),
        ambientFill: expect.stringMatching(/^rgba\(/),
      })
    }
  })

  it('keeps product CSS free of legacy blue presentation patches', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/app/globals.css'), 'utf8')

    expect(css).not.toMatch(/rgba\(\s*21\s*,\s*90\s*,\s*146/i)
    expect(css).not.toMatch(/rgba\(\s*92\s*,\s*159\s*,\s*210/i)
    expect(css).not.toMatch(/rgba\(\s*102\s*,\s*155\s*,\s*195/i)
    expect(css).not.toMatch(/^\[data-color-theme='[^']+'\]\s+\.student-viewer/m)
  })
})
