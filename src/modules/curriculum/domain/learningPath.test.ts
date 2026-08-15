import { describe, expect, it } from 'vitest'
import { CORE_LESSON_KEYS, type CoreLessonSummary } from './lesson'
import { LEARNING_PATH_GRADES, orderLearningPathLessons } from './learningPath'

function lesson(key: CoreLessonSummary['key']): CoreLessonSummary {
  return {
    key,
    revision: 2,
    title: key,
    shortTitle: key,
    kind: 'polyhedron',
    band: key.includes('pyramid') ? 'grade-8' : 'grade-7',
    description: key,
    primaryFormula: null,
    exampleCount: 3,
    hasExperiment: true,
    stepCount: 8,
  }
}

describe('learning path', () => {
  it('keeps the teacher-approved Grade 7-9 lesson order', () => {
    const expectedOrder = [
      'rectangular_prism',
      'cube',
      'triangular_prism',
      'quadrilateral_prism',
      'triangular_pyramid',
      'square_pyramid',
      'cylinder',
      'cone',
      'sphere',
    ]

    expect(LEARNING_PATH_GRADES.flatMap((grade) => grade.lessonKeys)).toEqual(expectedOrder)
    expect(orderLearningPathLessons([...CORE_LESSON_KEYS].reverse().map(lesson)).map((item) => item.key)).toEqual(expectedOrder)
  })
})
