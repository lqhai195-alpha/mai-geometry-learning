import { describe, expect, it } from 'vitest'
import { CORE_LESSON_KEYS } from '@/modules/curriculum/domain/lesson'
import { legacyCurriculumAdapter } from '@/modules/curriculum/infrastructure/legacyCurriculumAdapter'
import { buildWorkedExampleGeometry, workedExampleGeometrySpec } from './workedExampleGeometry'

describe('worked-example geometry', () => {
  it('builds every rectangular-prism example from its own a, b, c parameters', () => {
    const lesson = legacyCurriculumAdapter.getCoreLesson('rectangular_prism')!

    for (const example of lesson.examples) {
      const model = buildWorkedExampleGeometry(lesson, example)
      expect(model.spec.params).toMatchObject({
        a: example.params.a,
        b: example.params.b,
        c: example.params.c,
      })
      expect(model.spec.params.h).toBeUndefined()
      expect(model.measurements.height).toBe(example.params.c)
      expect(model.measurements.volume).toBe(example.params.a! * example.params.b! * example.params.c!)
    }
  })

  it('uses the actual side lengths in the triangular prism examples', () => {
    const triangularPrism = legacyCurriculumAdapter.getCoreLesson('triangular_prism')!
    const calendar = triangularPrism.examples[0]!
    const calendarSpec = workedExampleGeometrySpec(triangularPrism, calendar)
    expect(calendarSpec.params).toMatchObject({ a: 7, b: 20, c: 20 })
    expect(calendarSpec.params.h).toBe(calendar.params.h)
    expect(buildWorkedExampleGeometry(triangularPrism, calendar).measurements.perimeter).toBeCloseTo(47)

    const wheelChock = triangularPrism.examples[1]!
    expect(buildWorkedExampleGeometry(triangularPrism, wheelChock).measurements.baseArea).toBe(2700)
  })

  it('keeps source dimensions and units for the other worked examples', () => {
    const triangularPyramid = legacyCurriculumAdapter.getCoreLesson('triangular_pyramid')!
    const slantExample = triangularPyramid.examples[0]!
    const pyramidSpec = workedExampleGeometrySpec(triangularPyramid, slantExample)
    expect(pyramidSpec.params.h).toBeGreaterThan(0)
    expect(buildWorkedExampleGeometry(triangularPyramid, slantExample).vertices).not.toEqual({})

    const quadrilateralPrism = legacyCurriculumAdapter.getCoreLesson('quadrilateral_prism')!
    expect(buildWorkedExampleGeometry(quadrilateralPrism, quadrilateralPrism.examples[0]!).measurements.perimeter).toBeCloseTo(12)
    expect(buildWorkedExampleGeometry(quadrilateralPrism, quadrilateralPrism.examples[1]!).measurements.baseArea).toBeCloseTo(39)

    const squarePyramid = legacyCurriculumAdapter.getCoreLesson('square_pyramid')!
    expect(workedExampleGeometrySpec(squarePyramid, squarePyramid.examples[1]!).params.unit).toBe('mm')
    const cylinder = legacyCurriculumAdapter.getCoreLesson('cylinder')!
    expect(workedExampleGeometrySpec(cylinder, cylinder.examples[1]!).params.unit).toBe('m')
  })

  it('builds a finite interactive model for both examples of every core shape', () => {
    for (const key of CORE_LESSON_KEYS) {
      const lesson = legacyCurriculumAdapter.getCoreLesson(key)!
      expect(lesson.examples).toHaveLength(2)

      for (const example of lesson.examples) {
        const model = buildWorkedExampleGeometry(lesson, example)
        expect(Object.keys(model.vertices).length).toBeGreaterThan(0)
        expect(Object.values(model.vertices).every(({ position }) => (
          [position.x, position.y, position.z].every(Number.isFinite)
        ))).toBe(true)
        expect(Object.values(model.measurements).every((value) => (
          typeof value !== 'number' || Number.isFinite(value)
        ))).toBe(true)
      }
    }
  })
})
