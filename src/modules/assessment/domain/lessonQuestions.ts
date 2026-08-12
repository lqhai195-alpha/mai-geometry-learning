import type { LessonContent, LessonObject } from '@/lib/geo-ai/data/types'
import { matchingAnswerFromPairs, type MatchingPair } from '@/lib/geo-ai/practice/matching'
import type { GeometrySpec } from '@/types/geo-ai'
import type { AssessmentQuestion } from './question'

export function buildLessonAssessment(
  shape: GeometrySpec['shape'],
  lesson: LessonContent,
  blueprint: 'standard' | 'formula-discovery' = 'standard',
): AssessmentQuestion[] {
  const firstRecognition = lesson.recognition[0] ?? 'có các mặt, cạnh và đỉnh đặc trưng'
  const objectGroups = lesson.objects.filter((group: LessonObject) => group.items.length > 0)
  const firstObject = objectGroups[0]?.items[0]?.split(' — ')[0]?.trim() ?? 'đỉnh'
  const firstFormula = lesson.formulas[0]
  const formulaAnswer = firstFormula?.latex
    ? firstFormula.latex.replace(/\\/g, '').replace(/[{}]/g, '')
    : 'công thức đã học'

  if (shape === 'cube' || shape === 'rectangular_prism') {
    const isCube = shape === 'cube'
    const formulaPairs: MatchingPair[] = [
      { left: 'Sxq', right: 'Diện tích xung quanh' },
      { left: 'Stp', right: 'Diện tích toàn phần' },
      { left: 'Sđáy', right: 'Diện tích đáy' },
      { left: 'V', right: 'Thể tích' },
    ]
    const questions: AssessmentQuestion[] = [
      {
        id: 'recognition-1', type: 'choice', topic: 'recognition',
        answer: isCube ? '6 mặt đều là hình vuông' : '6 mặt đều là hình chữ nhật',
      },
      { id: 'objects-1', type: 'choice', topic: 'objects', answer: '8 đỉnh' },
      {
        id: 'formula-1', type: 'blank', topic: 'formulas',
        answer: isCube ? '6a²' : '2(a+b)h',
      },
      {
        id: 'matching-1', type: 'matching', topic: 'matching',
        options: formulaPairs, answer: matchingAnswerFromPairs(formulaPairs),
      },
    ]
    return blueprint === 'formula-discovery'
      ? questions.filter((question) => question.id !== 'matching-1')
      : questions
  }

  const objectPairs: MatchingPair[] = [
    { left: 'Đỉnh', right: 'Điểm góc của hình' },
    { left: 'Cạnh', right: 'Đoạn nối hai đỉnh' },
    { left: 'Mặt', right: 'Phần phẳng bao quanh hình' },
    { left: 'Công thức', right: 'Biểu thức tính đại lượng' },
  ]
  const questions: AssessmentQuestion[] = [
    { id: 'recognition-1', type: 'choice', topic: 'recognition', answer: firstRecognition },
    { id: 'objects-1', type: 'blank', topic: 'objects', answer: firstObject },
    { id: 'formula-1', type: 'blank', topic: 'formulas', answer: formulaAnswer },
    {
      id: 'matching-1', type: 'matching', topic: 'matching',
      options: objectPairs, answer: matchingAnswerFromPairs(objectPairs),
    },
  ]
  return blueprint === 'formula-discovery'
    ? questions.filter((question) => question.id !== 'matching-1')
    : questions
}
