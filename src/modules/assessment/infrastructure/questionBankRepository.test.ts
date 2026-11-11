import { describe, expect, it } from 'vitest'
import { CORE_LESSON_KEYS } from '@/modules/curriculum/domain/lesson'
import {
  publishedQuestionCapacity,
  selectPublishedClassroomAssessment,
  selectPublishedStandardAssessment,
} from './questionBankRepository'
import { TEACHER_DOCX_APPROVED_QUESTIONS } from '../domain/teacherDocxApprovedBank'
import teacherDocxSource from '../../../../data/teacher-docx-bank-2026-10-28.json'
import { gradeAssessment } from '../domain/grading'
import { toPublicQuestion } from '../domain/publicQuestion'

describe('published question selection', () => {
  it('keeps reviewed teacher DOCX questions available with exact source taxonomy', async () => {
    const questions = TEACHER_DOCX_APPROVED_QUESTIONS
    expect(questions).toHaveLength(469)
    expect(new Set(questions.map((question) => question.id)).size).toBe(469)
    expect(questions.map((question) => question.id)).toContain('teacher-20261028-cube-001')
    expect(questions.map((question) => question.id)).toContain('teacher-20261028-sphere-001')
    expect(questions.map((question) => question.id)).toContain('teacher-20261028-cone-001')
    expect(questions.map((question) => question.id)).toContain('teacher-20261028-cylinder-001')
    expect(questions.find((question) => question.id === 'teacher-20261028-rectangular_prism-006')?.assetSpec?.src)
      .toBe('/images/question-bank/teacher-docx/rectangular-prism-006-brick.png')
    const recoveredMath = questions.find((question) => question.id === 'teacher-20261028-quadrilateral_prism-020')
    expect(recoveredMath?.prompt).toContain('chu vi đáy là 24 cm')
    expect(recoveredMath?.prompt).toContain('chiều cao của lăng trụ là 15 cm')
    expect(recoveredMath?.answer).toBe('360 cm²')
    expect(questions.find((question) => question.id === 'teacher-20261028-quadrilateral_prism-031')?.answer).toBe('5 000 000 đồng')
    expect(questions.find((question) => question.id === 'teacher-20261028-sphere-014')?.answer).toBe('V = (4)/(3)πR³')
    expect(questions.find((question) => question.id === 'teacher-20261028-rectangular_prism-020')?.answer).toBe('15 m²')
    expect(questions.find((question) => question.id === 'teacher-20261028-rectangular_prism-037')?.answer).toBe('2 400 cm³')
    expect(questions.filter((question) => question.assetSpec)).toHaveLength(278)
    const correctedCube = questions.find((question) => question.id === 'teacher-20261028-cube-005')
    expect(correctedCube?.answer).toContain('8 đường chéo')
    expect(correctedCube?.answerSpec?.ownerCorrectionSha256).toBe('852404c1f72ad0bafcd36fff1f7e6844fea7d14814042f7ec17913a9efa13cb0')
    const originalThreeChoices = questions.find((question) => question.id === 'teacher-20261028-square_pyramid-014')
    expect(originalThreeChoices?.options).toEqual(['Hình A', 'Hình B', 'Hình C'])
    expect(originalThreeChoices?.answer).toBe('Hình C')
    expect(originalThreeChoices?.correctOptionId).toBe('option-3')
    expect(toPublicQuestion(originalThreeChoices!).options).toEqual(['Hình A', 'Hình B', 'Hình C'])
    expect(gradeAssessment([originalThreeChoices!], { [originalThreeChoices!.id]: 'Hình C' }).score).toBe(1)
    const sourceById = new Map(teacherDocxSource.questions.map((question) => [question.id, question]))
    for (const question of questions) {
      const original = sourceById.get(question.id)
      expect(question.answerSpec?.teacherLevel).toBe(original?.level)
      expect(question.answerSpec?.teacherCategory).toBe(original?.categoryCode)
    }
    const pyramidRecognition = questions.find((question) => question.id === 'teacher-20261028-square_pyramid-013')
    expect(pyramidRecognition?.answerSpec?.teacherCategory).toBe('surface_area')
    expect(pyramidRecognition?.topic).toBe('recognition')
    expect(questions.every((question) => question.status === 'published')).toBe(true)
    expect(questions.every((question) => ['elements', 'surface_area', 'volume'].includes(String(question.answerSpec?.teacherCategory)))).toBe(true)
  })
  it('keeps the 4/4/2 lesson blueprint and includes a visual question', async () => {
    for (const shapeKey of CORE_LESSON_KEYS) {
      const questions = await selectPublishedStandardAssessment({ shapeKey, random: () => 0.42 })

      expect(questions).toHaveLength(10)
      expect(questions?.filter((question) => question.difficulty === 'easy')).toHaveLength(4)
      expect(questions?.filter((question) => question.difficulty === 'medium')).toHaveLength(4)
      expect(questions?.filter((question) => question.difficulty === 'hard')).toHaveLength(2)
      expect(questions?.some((question) => Boolean(question.assetSpec))).toBe(true)
      expect(questions?.every((question) => !question.isAiGenerated)).toBe(true)
      for (const question of questions ?? []) {
        const answerIndex = (question.options as string[]).indexOf(question.answer)
        expect(question.correctOptionId).toBe(`option-${answerIndex + 1}`)
        expect((question.answerSpec?.optionDiagnostics as Record<string, { correct?: boolean }>)[`option-${answerIndex + 1}`]?.correct).toBe(true)
      }
    }
  })

  it('includes a visual question in a classroom assessment without changing its size', async () => {
    const questions = await selectPublishedClassroomAssessment({
      shapeKeys: ['cube', 'cylinder', 'sphere'],
      questionCount: 20,
      random: () => 0.31,
    })

    expect(questions).toHaveLength(20)
    expect(questions?.some((question) => Boolean(question.assetSpec))).toBe(true)
  })

  it('selects classroom questions only from the requested type and form', async () => {
    const capacity = await publishedQuestionCapacity(['sphere'], { teacherLevel: 'nhận biết', teacherCategory: 'elements' })
    expect(capacity.total).toBeGreaterThanOrEqual(5)
    const questions = await selectPublishedClassroomAssessment({
      shapeKeys: ['sphere'], questionCount: 5,
      teacherLevel: 'nhận biết', teacherCategory: 'elements', random: () => 0.37,
    })
    expect(questions).toHaveLength(5)
    expect(questions?.every((question) => question.answerSpec?.teacherLevel === 'nhận biết'
      && question.answerSpec?.teacherCategory === 'elements')).toBe(true)
  })

  it('returns every approved question in a small focused self-practice pool', async () => {
    const first = await selectPublishedStandardAssessment({ shapeKey: 'cube', practiceTopicCode: 'formula', allowPartial: true, random: () => 0.27 })
    const next = await selectPublishedStandardAssessment({ shapeKey: 'cube', practiceTopicCode: 'formula', allowPartial: true, random: () => 0.83 })
    expect(first).toHaveLength(8)
    expect(new Set(first?.map((question) => question.id))).toEqual(new Set(next?.map((question) => question.id)))
    expect(first?.map((question) => question.id)).not.toEqual(next?.map((question) => question.id))
  })

  it('supports a ten-question single-difficulty practice set when capacity exists', async () => {
    const questions = await selectPublishedStandardAssessment({ shapeKey: 'sphere', difficulty: 'hard', random: () => 0.17 })
    expect(questions).toHaveLength(10)
    expect(questions?.every((question) => !question.isAiGenerated)).toBe(true)
  })

  it('keeps the selected knowledge topic and treats difficulty as a preference when the exact slice is small', async () => {
    const questions = await selectPublishedStandardAssessment({
      shapeKey: 'cube',
      practiceTopicCode: 'fundamentals',
      difficulty: 'hard',
      random: () => 0.19,
      allowPartial: true,
    })

    expect(questions).toHaveLength(10)
    expect(questions?.every((question) => question.practiceTopicCode === 'fundamentals')).toBe(true)
  })

  it('reuses a small approved pool on later attempts while shuffling its order', async () => {
    const first = await selectPublishedStandardAssessment({ shapeKey: 'cube', practiceTopicCode: 'formula', allowPartial: true, random: () => 0.23 })
    const second = await selectPublishedStandardAssessment({
      shapeKey: 'cube', practiceTopicCode: 'formula', allowPartial: true, excludeQuestionIds: first?.map((question) => question.id), random: () => 0.83,
    })
    expect(second).toHaveLength(8)
    expect(new Set(first?.map((question) => question.id))).toEqual(new Set(second?.map((question) => question.id)))
    expect(first?.map((question) => question.id)).not.toEqual(second?.map((question) => question.id))
  })

  it('filters by the source level and category without padding unrelated questions', async () => {
    const questions = await selectPublishedStandardAssessment({
      shapeKey: 'sphere', teacherLevel: 'nhận biết', teacherCategory: 'elements', allowPartial: true,
    })
    expect(questions).toHaveLength(10)
    expect(new Set(questions?.map((question) => question.id)).size).toBe(10)
    const eligible = new Set([
      'teacher-20261028-sphere-001', 'teacher-20261028-sphere-002',
      'teacher-20261028-sphere-003', 'teacher-20261028-sphere-004',
      'teacher-20261028-sphere-005', 'teacher-20261028-sphere-006',
      'teacher-20261028-sphere-007', 'teacher-20261028-sphere-008',
      'teacher-20261028-sphere-009', 'teacher-20261028-sphere-010',
      'teacher-20261028-sphere-011', 'teacher-20261028-sphere-012',
      'teacher-20261028-sphere-013', 'teacher-20261028-sphere-014', 'teacher-20261028-sphere-015',
    ])
    expect(questions?.every((question) => eligible.has(question.id))).toBe(true)
    expect(await selectPublishedStandardAssessment({
      shapeKey: 'sphere', teacherLevel: 'vận dụng', teacherCategory: 'elements', allowPartial: true,
    })).toBeNull()
  })
})
