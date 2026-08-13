import { describe, expect, it } from 'vitest'
import { CORE_LESSON_KEYS, LESSON_STEP_KINDS } from '../domain/lesson'
import { legacyCurriculumAdapter } from './legacyCurriculumAdapter'

describe('legacyCurriculumAdapter', () => {
  it('exposes the nine grade 7-9 curriculum lessons', () => {
    const lessons = legacyCurriculumAdapter.listCoreLessons()

    expect(lessons).toHaveLength(9)
    expect(lessons.map((lesson) => lesson.key)).toEqual(CORE_LESSON_KEYS)
    expect(lessons.every((lesson) => lesson.exampleCount >= 3)).toBe(true)
    expect(lessons.find((lesson) => lesson.key === 'triangular_prism')?.band).toBe('grade-7')
    expect(lessons.find((lesson) => lesson.key === 'triangular_prism')?.title)
      .toBe('Hình lăng trụ đứng tam giác')
    expect(lessons.find((lesson) => lesson.key === 'triangular_pyramid')?.title)
      .toBe('Hình chóp tam giác đều')
  })

  it('derives stable ordered lesson steps without coupling them to React', () => {
    for (const key of CORE_LESSON_KEYS) {
      const lesson = legacyCurriculumAdapter.getCoreLesson(key)!
      const kinds = lesson.steps.map((step) => step.kind)

      expect(new Set(lesson.steps.map((step) => step.id)).size).toBe(lesson.steps.length)
      expect(lesson.steps.every((step) => step.id === `${key}:${step.kind}`)).toBe(true)
      expect(kinds).toEqual(LESSON_STEP_KINDS)
      expect(lesson.stepCount).toBe(lesson.steps.length)
      expect(lesson.revision).toBeGreaterThan(0)
    }
  })

  it('maps a legacy shape into a framework-independent learning lesson', () => {
    const lesson = legacyCurriculumAdapter.getCoreLesson('cube')

    expect(lesson?.title).toBe('Hình lập phương')
    expect(lesson?.geometry.edges).toHaveLength(12)
    expect(lesson?.geometry.faces).toHaveLength(6)
    expect(lesson?.geometry.measurements.volume).toBe(1)
    expect(lesson?.topology).toEqual({ vertices: 8, edges: 12, faces: 6 })
    expect(lesson?.recognition.length).toBeGreaterThanOrEqual(4)
    expect(lesson?.hasExperiment).toBe(true)
    expect(lesson?.source.adapter).toBe('legacy-geometry-library')
  })

  it('matches formula labels by meaning instead of legacy object order', () => {
    const sphere = legacyCurriculumAdapter.getCoreLesson('sphere')

    expect(sphere?.formulas.find((formula) => formula.label.includes('Diện tích'))?.plainText)
      .toBe('S = 4πR²')
    expect(sphere?.formulas.find((formula) => formula.label.includes('Thể tích'))?.plainText)
      .toBe('V = (4/3)πR³')
    expect(sphere?.topology).toEqual({ vertices: 0, edges: 0, faces: 1 })
  })

  it('does not expose grade 6 examples in the student curriculum', () => {
    const cube = legacyCurriculumAdapter.getCoreLesson('cube')
    const cuboid = legacyCurriculumAdapter.getCoreLesson('rectangular_prism')

    expect(cube?.examples).not.toHaveLength(0)
    expect(cuboid?.examples).not.toHaveLength(0)
    expect(cube?.band).toBe('grade-7')
    expect(cuboid?.band).toBe('grade-7')
  })

  it('does not leak arbitrary legacy shapes into the new product core', () => {
    expect(legacyCurriculumAdapter.getCoreLesson('hyperboloid')).toBeNull()
    expect(legacyCurriculumAdapter.getCoreLesson('unknown')).toBeNull()
  })
})
