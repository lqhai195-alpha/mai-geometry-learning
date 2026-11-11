import { describe, expect, it } from 'vitest'
import { CUBE_FORMULA_NARRATIONS, getCubeFormulaNarration } from './cubeFormulaNarration'

describe('cube formula narration', () => {
  it('provides one static Vbee clip for every cube formula', () => {
    expect(CUBE_FORMULA_NARRATIONS).toHaveLength(4)
    for (const entry of CUBE_FORMULA_NARRATIONS) {
      expect(entry.audioSrc).toMatch(/^\/audio\/cube\/v4\/formulas\/[a-z-]+\.mp3$/)
      expect(entry.speechText.length).toBeGreaterThan(40)
    }
  })

  it('falls back safely for a legacy formula id', () => {
    expect(getCubeFormulaNarration('unknown').id).toBe('lateral-area')
  })
})
