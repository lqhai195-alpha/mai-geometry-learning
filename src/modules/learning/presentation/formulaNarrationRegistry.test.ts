import { statSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { CUBE_FORMULA_NARRATIONS } from './cubeFormulaNarration'
import { RECTANGULAR_PRISM_FORMULA_NARRATIONS } from './rectangularPrismFormulaNarration'
import { TRIANGULAR_PRISM_FORMULA_NARRATIONS } from './triangularPrismFormulaNarration'
import { QUADRILATERAL_PRISM_FORMULA_NARRATIONS } from './quadrilateralPrismFormulaNarration'
import { TRIANGULAR_PYRAMID_FORMULA_NARRATIONS } from './triangularPyramidFormulaNarration'
import { SQUARE_PYRAMID_FORMULA_NARRATIONS } from './squarePyramidFormulaNarration'
import { CYLINDER_FORMULA_NARRATIONS } from './cylinderFormulaNarration'
import { CONE_FORMULA_NARRATIONS } from './coneFormulaNarration'
import { SPHERE_FORMULA_NARRATIONS } from './sphereFormulaNarration'

const narrations = [
  ...CUBE_FORMULA_NARRATIONS,
  ...RECTANGULAR_PRISM_FORMULA_NARRATIONS,
  ...TRIANGULAR_PRISM_FORMULA_NARRATIONS,
  ...QUADRILATERAL_PRISM_FORMULA_NARRATIONS,
  ...TRIANGULAR_PYRAMID_FORMULA_NARRATIONS,
  ...SQUARE_PYRAMID_FORMULA_NARRATIONS,
  ...CYLINDER_FORMULA_NARRATIONS,
  ...CONE_FORMULA_NARRATIONS,
  ...SPHERE_FORMULA_NARRATIONS,
]

describe('formula narration across lessons', () => {
  it('uses a verbal explanation, a readable formula, and a definition of its variables', () => {
    expect(narrations).toHaveLength(22)
    for (const entry of narrations) {
      expect(entry.speechText).toMatch(/^.+\. Công thức là .+; với .+\.$/)
      expect(entry.speechText).not.toMatch(/xiệt|xiẹt|Sxq|Stp|[=×π²³]/i)
      expect(entry.speechText).not.toMatch(/\bV\b/)
      expect(entry.audioSrc).toMatch(/^\/audio\/[a-z_]+\/v4\/formulas\/[a-z-]+\.mp3$/)
    }
  })

  it('reads both rectangular prism formulas with all three dimensions explained', () => {
    for (const entry of RECTANGULAR_PRISM_FORMULA_NARRATIONS) {
      expect(entry.speechText).toContain('a là chiều dài, b là chiều rộng và c là chiều cao')
    }
  })

  it('pronounces the volume symbol as vê in every lesson', () => {
    const volumeNarrations = narrations.filter((entry) => entry.id === 'volume')
    expect(volumeNarrations).toHaveLength(9)
    for (const entry of volumeNarrations) {
      expect(entry.speechText).toContain('Công thức là vê bằng')
      expect(entry.speechText).not.toContain('Công thức là V bằng')
    }
  })

  it('has a generated audio file for every formula shown in the lessons', () => {
    for (const entry of narrations) {
      const file = path.join(process.cwd(), 'public', entry.audioSrc.slice(1))
      expect(statSync(file).size).toBeGreaterThan(1000)
    }
  })
})
