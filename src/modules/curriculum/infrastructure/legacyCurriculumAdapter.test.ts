import { describe, expect, it } from 'vitest'
import { CORE_LESSON_KEYS, LESSON_STEP_KINDS } from '../domain/lesson'
import { legacyCurriculumAdapter } from './legacyCurriculumAdapter'

describe('legacyCurriculumAdapter', () => {
  it('exposes the nine grade 7-9 curriculum lessons', () => {
    const lessons = legacyCurriculumAdapter.listCoreLessons()

    expect(lessons).toHaveLength(9)
    expect(lessons.map((lesson) => lesson.key)).toEqual(CORE_LESSON_KEYS)
    expect(lessons.every((lesson) => ['rectangular_prism', 'cube', 'triangular_prism', 'quadrilateral_prism', 'triangular_pyramid', 'square_pyramid', 'cylinder', 'cone', 'sphere'].includes(lesson.key) ? lesson.exampleCount === 2 : lesson.exampleCount >= 3)).toBe(true)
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

  it('uses the two source examples for the rectangular prism lesson', () => {
    const cuboid = legacyCurriculumAdapter.getCoreLesson('rectangular_prism')

    expect(cuboid?.examples).toHaveLength(2)
    expect(cuboid?.examples.map((example) => example.id)).toEqual([
      'rectangular-prism-example-plastic-tray',
      'rectangular-prism-example-milk-volume',
    ])
    expect(cuboid?.examples.every((example) => example.required)).toBe(true)
  })

  it('uses distinct dimensions for the rectangular prism lesson model', () => {
    const cuboid = legacyCurriculumAdapter.getCoreLesson('rectangular_prism')

    expect(cuboid?.defaultSpec.params).toMatchObject({ a: 4, b: 3, c: 2 })
    expect(cuboid?.geometry.edges.find((edge) => edge.id === 'AB')?.length).toBe(4)
    expect(cuboid?.geometry.edges.find((edge) => edge.id === 'BC')?.length).toBe(3)
    expect(cuboid?.geometry.edges.find((edge) => edge.id === 'AA1')?.length).toBe(2)
    expect(cuboid?.geometry.edges.find((edge) => edge.id === 'AA1')?.paramKey).toBe('c')
    expect(cuboid?.objects.find((group) => group.label === 'Đường chéo')?.items)
      .toEqual(['AC′, BD′, CA′, DB′ — bốn đường chéo không gian'])
  })

  it('places guided examples before the cube assessment', () => {
    const cube = legacyCurriculumAdapter.getCoreLesson('cube')
    expect(cube?.examples).toHaveLength(2)
    expect(cube?.examples.filter((example) => example.required)).toHaveLength(2)
    expect(cube?.steps.map((step) => step.kind).slice(-2)).toEqual(['examples', 'practice'])
    expect(cube?.formulas.map((formula) => formula.id)).toEqual(['lateral-area', 'volume'])
  })

  it('exposes the quadrilateral prism as a complete guided lesson', () => {
    const lesson = legacyCurriculumAdapter.getCoreLesson('quadrilateral_prism')

    expect(lesson?.examples).toHaveLength(2)
    expect(lesson?.examples.map((example) => example.id)).toEqual([
      'quadrilateral-prism-example-rhombus-area',
      'quadrilateral-prism-example-trapezoid-volume',
    ])
    expect(lesson?.examples.every((example) => example.required)).toBe(true)
    expect(lesson?.formulas.map((formula) => formula.id)).toEqual(['lateral-area', 'volume'])
    expect(lesson?.geometry.vertices).toHaveProperty('D1')
    expect(lesson?.geometry.faces).toHaveLength(6)
  })

  it('exposes the triangular pyramid as a complete guided lesson', () => {
    const lesson = legacyCurriculumAdapter.getCoreLesson('triangular_pyramid')

    expect(lesson?.band).toBe('grade-8')
    expect(lesson?.examples).toHaveLength(2)
    expect(lesson?.examples.every((example) => example.required)).toBe(true)
    expect(lesson?.formulas.map((formula) => formula.id)).toEqual(['lateral-area', 'volume'])
    expect(lesson?.topology).toEqual({ vertices: 4, edges: 6, faces: 4 })
    expect(lesson?.geometry.specialPoints.map((point) => point.id)).toEqual(['O', 'H'])
    expect(lesson?.geometry.edges.filter((edge) => edge.type === 'radius' || edge.type === 'special').map((edge) => edge.id))
      .toEqual(['SO', 'SH'])
    expect(lesson?.steps.find((step) => step.kind === 'examples'))
      .toMatchObject({ requiredExampleIds: [
        'triangular-pyramid-example-5-6-lateral-area',
        'triangular-pyramid-example-6-10-volume',
      ] })
  })

  it('exposes the square pyramid as a complete guided lesson', () => {
    const lesson = legacyCurriculumAdapter.getCoreLesson('square_pyramid')

    expect(lesson?.band).toBe('grade-8')
    expect(lesson?.examples).toHaveLength(2)
    expect(lesson?.examples.every((example) => example.required)).toBe(true)
    expect(lesson?.formulas.map((formula) => formula.id)).toEqual(['lateral-area', 'volume'])
    expect(lesson?.topology).toEqual({ vertices: 5, edges: 8, faces: 5 })
    expect(lesson?.geometry.specialPoints.map((point) => point.id)).toEqual(['O', 'H'])
    expect(lesson?.geometry.edges.filter((edge) => edge.type === 'radius' || edge.type === 'special').map((edge) => edge.id))
      .toEqual(['SO', 'SH'])
    expect(lesson?.steps.find((step) => step.kind === 'examples'))
      .toMatchObject({ requiredExampleIds: [
        'square-pyramid-example-a6-h4-d5-area-volume',
        'square-pyramid-example-a25-h27-volume',
      ] })
  })

  it('exposes the cylinder as a complete guided lesson without polyhedron topology', () => {
    const lesson = legacyCurriculumAdapter.getCoreLesson('cylinder')

    expect(lesson?.band).toBe('grade-9')
    expect(lesson?.examples).toHaveLength(2)
    expect(lesson?.examples.every((example) => example.required)).toBe(true)
    expect(lesson?.formulas.map((formula) => formula.id)).toEqual(['lateral-area', 'volume'])
    expect(lesson?.topology).toEqual({ vertices: 0, edges: 0, faces: 3 })
    expect(lesson?.geometry.specialPoints.map((point) => point.id)).toEqual(['O', 'O1', 'A', 'B', 'C', 'D'])
    expect(lesson?.geometry.edges.map((edge) => edge.id)).toEqual(['OO1', 'O1A', 'OC', 'AB', 'CD'])
    expect(lesson?.steps.find((step) => step.kind === 'examples'))
      .toMatchObject({ requiredExampleIds: [
        'cylinder-example-r4-h6-lateral-area',
        'cylinder-example-water-tank-area-volume',
      ] })
  })

  it('exposes the cone as a complete guided lesson with its reference geometry', () => {
    const lesson = legacyCurriculumAdapter.getCoreLesson('cone')

    expect(lesson?.band).toBe('grade-9')
    expect(lesson?.examples).toHaveLength(2)
    expect(lesson?.examples.every((example) => example.required)).toBe(true)
    expect(lesson?.formulas.map((formula) => formula.id)).toEqual(['lateral-area', 'volume'])
    expect(lesson?.topology).toEqual({ vertices: 1, edges: 0, faces: 2 })
    expect(lesson?.geometry.specialPoints.map((point) => point.id)).toEqual(['O', 'A', 'B'])
    expect(lesson?.geometry.edges.map((edge) => edge.id)).toEqual(['SO', 'OA', 'SA', 'SB'])
    expect(lesson?.steps.find((step) => step.kind === 'examples'))
      .toMatchObject({ requiredExampleIds: [
        'cone-example-r6-l10-area-volume',
        'cone-example-l13-h12-area-volume',
      ] })
  })

  it('exposes the sphere as a complete guided lesson without fake polyhedron vertices', () => {
    const lesson = legacyCurriculumAdapter.getCoreLesson('sphere')

    expect(lesson?.band).toBe('grade-9')
    expect(lesson?.examples).toHaveLength(2)
    expect(lesson?.examples.every((example) => example.required)).toBe(true)
    expect(lesson?.formulas.map((formula) => formula.id)).toEqual(['surface-area', 'volume'])
    expect(lesson?.topology).toEqual({ vertices: 0, edges: 0, faces: 1 })
    expect(lesson?.geometry.specialPoints.map((point) => point.id)).toEqual(['O', 'A', 'B', 'M'])
    expect(lesson?.geometry.edges.map((edge) => edge.id)).toEqual(['OM', 'AB'])
    expect(lesson?.steps.find((step) => step.kind === 'examples'))
      .toMatchObject({ requiredExampleIds: [
        'sphere-example-radius-10-area-volume',
        'sphere-example-football-22-volume',
      ] })
  })

  it('does not leak arbitrary legacy shapes into the new product core', () => {
    expect(legacyCurriculumAdapter.getCoreLesson('hyperboloid')).toBeNull()
    expect(legacyCurriculumAdapter.getCoreLesson('unknown')).toBeNull()
  })
})
