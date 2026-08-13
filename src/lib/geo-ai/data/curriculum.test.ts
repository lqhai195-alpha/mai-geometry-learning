import { describe, expect, it } from 'vitest'
import shapesDatabase from './shapes-data.seed'
import { normalizeStudentExamples } from './curriculum'
import type { ExampleDef } from './types'

const examples = shapesDatabase.examples as ExampleDef[]

describe('student curriculum scope', () => {
  it('exposes only grades 7-9 and selected curriculum shapes', () => {
    const normalized = normalizeStudentExamples(examples)

    expect(normalized.length).toBeGreaterThan(0)
    expect(normalized.every((example) => example.grade !== 'lop6')).toBe(true)
    expect(normalized.some((example) => example.shapeKey === 'point')).toBe(false)
    expect(normalized.some((example) => example.shapeKey === 'hyperboloid')).toBe(false)
  })

  it('migrates reusable cube and cuboid examples into grade 7', () => {
    const normalized = normalizeStudentExamples(examples)
    const migrated = normalized.filter((example) =>
      example.shapeKey === 'cube' || example.shapeKey === 'rectangular_prism',
    )

    expect(migrated).not.toHaveLength(0)
    expect(migrated.every((example) => example.grade === 'lop7')).toBe(true)
  })
})
