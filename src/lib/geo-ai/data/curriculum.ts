import type { ExampleDef } from './types'

export const CURRICULUM_SHAPE_KEYS = [
  'rectangular_prism',
  'cube',
  'triangular_prism',
  'quadrilateral_prism',
  'triangular_pyramid',
  'square_pyramid',
  'cylinder',
  'cone',
  'sphere',
] as const

export const CURRICULUM_SHAPES = new Set<string>(CURRICULUM_SHAPE_KEYS)
export const STUDENT_GRADES = ['lop7', 'lop8', 'lop9'] as const
export type StudentGrade = (typeof STUDENT_GRADES)[number]

// Bump this whenever the student-facing catalog contract changes so stale
// localStorage cannot reintroduce quarantined legacy content.
export const PUBLIC_CURRICULUM_SCHEMA_VERSION = 3

const MIGRATED_TO_GRADE_7 = new Set(['rectangular_prism', 'cube'])

export function isCurriculumShape(shapeKey: string): boolean {
  return CURRICULUM_SHAPES.has(shapeKey)
}

export function isStudentGrade(grade: string): grade is StudentGrade {
  return (STUDENT_GRADES as readonly string[]).includes(grade)
}

export function normalizeStudentExample(example: ExampleDef): ExampleDef | null {
  if (!isCurriculumShape(example.shapeKey)) return null
  if (isStudentGrade(example.grade)) return example

  // The inherited data marked cuboid/cube examples as grade 6. The supplied
  // grade-7 materials explicitly teach both topics, so reuse the exercises
  // while removing the obsolete grade-6 classification from the product.
  if (example.grade === 'lop6' && MIGRATED_TO_GRADE_7.has(example.shapeKey)) {
    return { ...example, grade: 'lop7' }
  }

  return null
}

export function normalizeStudentExamples(examples: ExampleDef[]): ExampleDef[] {
  return examples.flatMap((example) => {
    const normalized = normalizeStudentExample(example)
    return normalized ? [normalized] : []
  })
}

export function publicCurriculumVersion(storageVersion: number): number {
  return storageVersion * 100 + PUBLIC_CURRICULUM_SCHEMA_VERSION
}
