import { describe, expect, it } from 'vitest'
import { legacyCurriculumAdapter } from './legacyCurriculumAdapter'

describe('legacyCurriculumAdapter', () => {
  it('exposes only the eight reviewed curriculum candidates', () => {
    const lessons = legacyCurriculumAdapter.listCoreLessons()

    expect(lessons).toHaveLength(8)
    expect(lessons.map((lesson) => lesson.key)).toEqual([
      'rectangular_prism',
      'cube',
      'triangular_prism',
      'triangular_pyramid',
      'square_pyramid',
      'cylinder',
      'cone',
      'sphere',
    ])
    expect(lessons.every((lesson) => lesson.exampleCount >= 3)).toBe(true)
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
      .toBe('S = 4πr²')
    expect(sphere?.formulas.find((formula) => formula.label.includes('Thể tích'))?.plainText)
      .toBe('V = (4/3)πr³')
    expect(sphere?.topology).toEqual({ vertices: 0, edges: 0, faces: 1 })
  })

  it('does not leak arbitrary legacy shapes into the new product core', () => {
    expect(legacyCurriculumAdapter.getCoreLesson('hyperboloid')).toBeNull()
    expect(legacyCurriculumAdapter.getCoreLesson('unknown')).toBeNull()
  })
})
