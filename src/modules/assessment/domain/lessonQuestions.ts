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
        prompt: isCube ? 'Hình lập phương có đặc điểm nào đúng?' : 'Hình hộp chữ nhật có đặc điểm nào đúng?',
        options: isCube
          ? ['6 mặt đều là hình vuông', 'Chỉ có 4 cạnh', 'Không có đỉnh', 'Có đúng 1 mặt']
          : ['6 mặt đều là hình chữ nhật', 'Chỉ có một mặt đáy', 'Không có cạnh bên', 'Không có đỉnh'],
        answer: isCube ? '6 mặt đều là hình vuông' : '6 mặt đều là hình chữ nhật',
        hint: 'Xem lại mục Dấu hiệu nhận biết.',
      },
      {
        id: 'objects-1', type: 'choice', topic: 'objects',
        prompt: 'Một hình hộp/lập phương có bao nhiêu đỉnh?',
        options: ['8 đỉnh', '6 đỉnh', '12 đỉnh', '4 đỉnh'],
        answer: '8 đỉnh',
        hint: 'Đếm các điểm góc của hình.',
      },
      {
        id: 'formula-1', type: 'blank', topic: 'formulas',
        prompt: isCube
          ? 'Điền công thức diện tích toàn phần hình lập phương: Stp = ____'
          : 'Điền công thức diện tích xung quanh hình hộp chữ nhật: Sxq = ____',
        answer: isCube ? '6a²' : '2(a+b)c',
        hint: 'Xem lại mục Công thức.',
      },
      {
        id: 'matching-1', type: 'matching', topic: 'formulas',
        prompt: 'Ghép ký hiệu với ý nghĩa đúng',
        options: formulaPairs, answer: matchingAnswerFromPairs(formulaPairs),
        hint: 'Xem lại mục Công thức.',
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
    {
      id: 'recognition-1', type: 'choice', topic: 'recognition',
      prompt: 'Dấu hiệu nhận biết nào phù hợp với hình này?',
      options: [firstRecognition, 'Không có cạnh hoặc mặt nào', 'Luôn là hình phẳng', 'Không có yếu tố đặc trưng'],
      answer: firstRecognition,
      hint: 'Xem lại mục Dấu hiệu nhận biết.',
    },
    {
      id: 'objects-1', type: 'blank', topic: 'objects',
      prompt: 'Điền tên một đối tượng hình học quan trọng của hình này: ____',
      answer: firstObject,
      hint: 'Xem lại mục Đối tượng hình học.',
    },
    {
      id: 'formula-1', type: 'blank', topic: 'formulas',
      prompt: firstFormula ? `Điền công thức cho "${firstFormula.title}": ____` : 'Điền một công thức quan trọng: ____',
      answer: formulaAnswer,
      hint: 'Xem lại mục Công thức.',
    },
    {
      id: 'matching-1', type: 'matching', topic: 'objects',
      prompt: 'Ghép khái niệm với ý nghĩa đúng',
      options: objectPairs, answer: matchingAnswerFromPairs(objectPairs),
      hint: 'Xem lại mục Đối tượng hình học.',
    },
  ]
  return blueprint === 'formula-discovery'
    ? questions.filter((question) => question.id !== 'matching-1')
    : questions
}
