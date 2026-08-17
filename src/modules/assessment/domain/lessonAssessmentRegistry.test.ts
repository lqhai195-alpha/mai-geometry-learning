import { describe, expect, it } from 'vitest'
import { curatedAssessmentCapacity, selectCuratedClassroomExamAssessment, selectCuratedLessonAssessment } from './lessonAssessmentRegistry'

describe('selectCuratedLessonAssessment', () => {
  it('serves the curated ten-question quadrilateral prism assessment', () => {
    const questions = selectCuratedLessonAssessment('quadrilateral_prism', () => 0.25)

    expect(questions).toHaveLength(10)
    expect(questions?.every((question) => question.id.startsWith('quad-prism-'))).toBe(true)
  })

  it('serves the curated ten-question triangular pyramid assessment', () => {
    const questions = selectCuratedLessonAssessment('triangular_pyramid', () => 0.25)

    expect(questions).toHaveLength(10)
    expect(questions?.every((question) => question.id.startsWith('tri-pyramid-'))).toBe(true)
    expect(questions?.some((question) => question.answer === 'SO')).toBe(true)
    expect(questions?.some((question) => question.answer === 'Trung đoạn SH')).toBe(true)
  })

  it('serves the curated ten-question square pyramid assessment', () => {
    const questions = selectCuratedLessonAssessment('square_pyramid', () => 0.25)

    expect(questions).toHaveLength(10)
    expect(questions?.every((question) => question.id.startsWith('square-pyramid-'))).toBe(true)
    expect(questions?.some((question) => question.answer === 'Giao điểm hai đường chéo AC và BD')).toBe(true)
    expect(questions?.some((question) => question.answer === 'Trung đoạn SH')).toBe(true)
  })

  it('serves the curated ten-question cylinder assessment', () => {
    const questions = selectCuratedLessonAssessment('cylinder', () => 0.25)

    expect(questions).toHaveLength(10)
    expect(questions?.every((question) => question.id.startsWith('cylinder-'))).toBe(true)
    expect(questions?.some((question) => question.answer === '30π cm²')).toBe(true)
    expect(questions?.some((question) => question.answer === '160π cm³')).toBe(true)
  })

  it('serves the curated ten-question cone assessment', () => {
    const questions = selectCuratedLessonAssessment('cone', () => 0.25)

    expect(questions).toHaveLength(10)
    expect(questions?.every((question) => question.id.startsWith('cone-'))).toBe(true)
    expect(questions?.some((question) => question.answer === '15π cm²')).toBe(true)
    expect(questions?.some((question) => question.answer === '12π cm³')).toBe(true)
  })

  it('serves the curated ten-question sphere assessment', () => {
    const questions = selectCuratedLessonAssessment('sphere', () => 0.25)

    expect(questions).toHaveLength(10)
    expect(questions?.every((question) => question.id.startsWith('sphere-'))).toBe(true)
    expect(questions?.some((question) => question.answer === '36π cm²')).toBe(true)
    expect(questions?.some((question) => question.answer === '288π cm³')).toBe(true)
  })

  it('returns null when a lesson uses generated fallback questions', () => {
    expect(selectCuratedLessonAssessment('unknown', () => 0.25)).toBeNull()
  })

  it('builds a configurable multi-shape exam without duplicate questions', () => {
    const questions = selectCuratedClassroomExamAssessment({
      shapeKeys: ['cube', 'rectangular_prism'],
      questionCount: 20,
      difficulty: 'hard',
      random: () => 0.25,
    })

    expect(questions).toHaveLength(20)
    expect(new Set(questions?.map((question) => question.id)).size).toBe(20)
    expect(questions?.some((question) => question.id.startsWith('cube-'))).toBe(true)
    expect(questions?.some((question) => question.id.startsWith('cuboid-'))).toBe(true)
    expect(questions?.filter((question) => question.difficulty === 'easy')).toHaveLength(4)
    expect(questions?.filter((question) => question.difficulty === 'medium')).toHaveLength(8)
    expect(questions?.filter((question) => question.difficulty === 'hard')).toHaveLength(8)
  })

  it('rejects a question count above the unique approved capacity', () => {
    expect(curatedAssessmentCapacity(['cone'])).toMatchObject({ total: 12 })
    expect(selectCuratedClassroomExamAssessment({
      shapeKeys: ['cone'],
      questionCount: 13,
      difficulty: 'medium',
      random: () => 0.5,
    })).toBeNull()
  })
})
