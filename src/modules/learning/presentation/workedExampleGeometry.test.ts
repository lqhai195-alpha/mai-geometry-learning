import { describe, expect, it } from 'vitest'
import { legacyCurriculumAdapter } from '@/modules/curriculum/infrastructure/legacyCurriculumAdapter'
import { buildWorkedExampleGeometry } from './workedExampleGeometry'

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
})
