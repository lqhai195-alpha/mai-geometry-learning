import { describe, expect, it } from 'vitest'
import { gradeAssessment } from './grading'
import { matchingAnswerFromPairs } from '@/lib/geo-ai/practice/matching'

describe('gradeAssessment', () => {
  it('reports the teacher source category for an incorrect reviewed question', () => {
    const result = gradeAssessment([{
      id: 'teacher-1', type: 'choice', topic: 'formulas', prompt: 'Diện tích?',
      options: ['16 m²', '25 m²'], answer: '16 m²', sourceKind: 'teacher_docx',
      practiceTopicCode: 'direct_calculation', answerSpec: { teacherCategory: 'surface_area', teacherLevel: 'thông hiểu' },
    }], { 'teacher-1': '25 m²' })
    expect(result.weakTeacherCategories).toEqual(['surface_area'])
    expect(result.weakTeacherLevels).toEqual(['thông hiểu'])
    expect(result.weakPracticeTopics).toEqual(['direct_calculation'])
  })

  it('computes the score and weak topics on the server model', () => {
    const pairs = [{ left: 'V', right: 'Thể tích' }]
    const result = gradeAssessment([
      { id: 'q1', type: 'choice', topic: 'recognition', prompt: 'Có bao nhiêu đỉnh?', answer: '8 đỉnh' },
      { id: 'q2', type: 'matching', topic: 'matching', prompt: 'Ghép cặp', answer: matchingAnswerFromPairs(pairs), options: pairs },
    ], {
      q1: '6 đỉnh',
      q2: { V: 'Thể tích' },
    })

    expect(result.score).toBe(1)
    expect(result.total).toBe(2)
    expect(result.weakTopics).toEqual(['recognition'])
  })

  it('does not collapse distinct numeric or multiplication choices', () => {
    const result = gradeAssessment([
      { id: 'decimal', type: 'choice', topic: 'formulas', prompt: 'Chọn số đúng', answer: '3.14', options: ['3.14', '314'] },
      { id: 'product', type: 'choice', topic: 'formulas', prompt: 'Chọn tích đúng', answer: '2×3', options: ['2×3', '23'] },
    ], {
      decimal: '314',
      product: '23',
    })

    expect(result.score).toBe(0)
  })

  it('accepts equivalent free-response formulas and declared numeric tolerance', () => {
    const result = gradeAssessment([
      { id: 'formula', type: 'blank', topic: 'formulas', prompt: 'Rút gọn', answer: '2(a+b)' },
      {
        id: 'numeric',
        type: 'blank',
        topic: 'formulas',
        prompt: 'Đo gần đúng',
        answer: '3.14 cm',
        answerSpec: { tolerance: 0.01, unit: 'cm' },
      },
    ], {
      formula: '2a+2b',
      numeric: '3,141 cm',
    })

    expect(result.score).toBe(2)
  })

  it('rejects empty free-response answers and missing required units', () => {
    const result = gradeAssessment([
      { id: 'empty', type: 'blank', topic: 'formulas', prompt: 'Điền số', answer: '0' },
      {
        id: 'unit',
        type: 'blank',
        topic: 'formulas',
        prompt: 'Điền độ dài',
        answer: '12 cm',
        answerSpec: { unit: 'cm' },
      },
    ], {
      empty: '',
      unit: '12',
    })

    expect(result.score).toBe(0)
  })
})
