import type { AssessmentQuestion, AssessmentSkill, QuestionDifficulty } from './question'

type TriangularPyramidQuestion = AssessmentQuestion & {
  type: 'choice'
  options: string[]
  explanation: string
  difficulty: QuestionDifficulty
  skill: AssessmentSkill
}

function choice(input: Omit<TriangularPyramidQuestion, 'type' | 'topic' | 'hint'> & { topic?: TriangularPyramidQuestion['topic'] }): TriangularPyramidQuestion {
  return {
    ...input,
    type: 'choice',
    topic: input.topic ?? (input.skill === 'recognition' ? 'recognition' : input.skill === 'structure' ? 'objects' : input.skill === 'formula' ? 'formulas' : 'custom'),
    hint: 'Đối chiếu mô hình, vai trò của SO, SH và công thức trước khi chọn.',
  }
}

export const TRIANGULAR_PYRAMID_QUESTION_BANK: readonly TriangularPyramidQuestion[] = [
  choice({ id: 'tri-pyramid-rec-01', skill: 'recognition', difficulty: 'easy', prompt: 'Mặt đáy của hình chóp tam giác đều S.ABC là mặt nào?', options: ['ABC', 'SAB', 'SBC', 'SAC'], answer: 'ABC', explanation: 'ABC là tam giác đều làm mặt đáy; ba mặt chứa S là các mặt bên.' }),
  choice({ id: 'tri-pyramid-rec-02', skill: 'recognition', difficulty: 'easy', prompt: 'Các mặt bên của hình chóp tam giác đều có đặc điểm nào?', options: ['Là các tam giác cân bằng nhau', 'Là các hình chữ nhật', 'Là các tam giác vuông bất kỳ', 'Là các hình thang'], answer: 'Là các tam giác cân bằng nhau', explanation: 'Ba mặt bên là các tam giác cân bằng nhau và có chung đỉnh S.' }),
  choice({ id: 'tri-pyramid-rec-03', skill: 'recognition', difficulty: 'easy', prompt: 'Trong hình chóp S.ABC, đoạn nào là đường cao của hình chóp?', options: ['SO', 'SH', 'SA', 'AB'], answer: 'SO', explanation: 'SO vuông góc với mặt phẳng đáy tại O nên là chiều cao h của hình chóp.' }),
  choice({ id: 'tri-pyramid-struct-01', skill: 'structure', difficulty: 'easy', prompt: 'Hình chóp tam giác đều có bao nhiêu đỉnh?', options: ['3 đỉnh', '4 đỉnh', '5 đỉnh', '6 đỉnh'], answer: '4 đỉnh', explanation: 'Có ba đỉnh đáy A, B, C và một đỉnh chóp S.' }),
  choice({ id: 'tri-pyramid-struct-02', skill: 'structure', difficulty: 'medium', prompt: 'Hình chóp tam giác đều có bao nhiêu cạnh của khối?', options: ['4 cạnh', '5 cạnh', '6 cạnh', '8 cạnh'], answer: '6 cạnh', explanation: 'Có ba cạnh đáy AB, BC, AC và ba cạnh bên SA, SB, SC. SO và SH là đoạn đặc biệt, không phải cạnh của khối.' }),
  choice({ id: 'tri-pyramid-formula-01', skill: 'formula', difficulty: 'easy', prompt: 'Công thức diện tích xung quanh của hình chóp tam giác đều là gì?', options: ['Sxq = p.d', 'Sxq = Sđáy.h', 'Sxq = 2p.h', 'Sxq = p + d'], answer: 'Sxq = p.d', explanation: 'Diện tích xung quanh bằng nửa chu vi đáy p nhân trung đoạn d.' }),
  choice({ id: 'tri-pyramid-formula-02', skill: 'formula', difficulty: 'easy', prompt: 'Công thức thể tích hình chóp tam giác đều là gì?', options: ['V = (1/3)Sđáy.h', 'V = Sđáy.h', 'V = p.d', 'V = 3Sđáy.h'], answer: 'V = (1/3)Sđáy.h', explanation: 'Thể tích hình chóp bằng một phần ba diện tích đáy nhân chiều cao.' }),
  choice({ id: 'tri-pyramid-formula-03', skill: 'formula', difficulty: 'medium', prompt: 'Trong công thức Sxq = p.d, đại lượng d là đoạn nào trên hình?', options: ['Trung đoạn SH', 'Đường cao SO', 'Cạnh bên SA', 'Cạnh đáy AB'], answer: 'Trung đoạn SH', explanation: 'd là chiều cao của một mặt bên, tức trung đoạn SH; không phải chiều cao SO của khối.' }),
  choice({ id: 'tri-pyramid-calc-01', skill: 'calculation', difficulty: 'medium', prompt: 'Cạnh đáy bằng 5 cm và trung đoạn d = 6 cm. Sxq bằng bao nhiêu?', options: ['30 cm²', '45 cm²', '60 cm²', '90 cm²'], answer: '45 cm²', explanation: 'p = (3 × 5) ÷ 2 = 7,5 cm; Sxq = 7,5 × 6 = 45 cm².' }),
  choice({ id: 'tri-pyramid-calc-02', skill: 'calculation', difficulty: 'medium', prompt: 'Một hình chóp có Sđáy = 24 cm² và h = 5 cm. Thể tích bằng bao nhiêu?', options: ['24 cm³', '40 cm³', '60 cm³', '120 cm³'], answer: '40 cm³', explanation: 'V = (1/3) × 24 × 5 = 40 cm³.' }),
  choice({ id: 'tri-pyramid-app-01', skill: 'application', difficulty: 'hard', prompt: 'Một lăng trụ và hình chóp có cùng đáy, cùng chiều cao. Nếu lăng trụ có thể tích 150 cm³ thì hình chóp có thể tích bao nhiêu?', options: ['50 cm³', '75 cm³', '150 cm³', '450 cm³'], answer: '50 cm³', explanation: 'Thể tích hình chóp bằng một phần ba thể tích lăng trụ tương ứng: 150 ÷ 3 = 50 cm³.' }),
  choice({ id: 'tri-pyramid-reason-01', skill: 'reasoning', difficulty: 'hard', prompt: 'Nếu giữ nguyên diện tích đáy và tăng chiều cao SO gấp đôi, thể tích hình chóp thay đổi thế nào?', options: ['Không đổi', 'Tăng gấp đôi', 'Tăng gấp ba', 'Tăng gấp bốn'], answer: 'Tăng gấp đôi', explanation: 'V = (1/3)Sđáy.h nên khi Sđáy không đổi, thể tích tỉ lệ thuận với h.' }),
] as const

const STANDARD_SLOTS: ReadonlyArray<{ skill: AssessmentSkill; difficulty: QuestionDifficulty; count: number }> = [
  { skill: 'recognition', difficulty: 'easy', count: 2 },
  { skill: 'structure', difficulty: 'easy', count: 1 },
  { skill: 'structure', difficulty: 'medium', count: 1 },
  { skill: 'formula', difficulty: 'easy', count: 1 },
  { skill: 'formula', difficulty: 'medium', count: 1 },
  { skill: 'calculation', difficulty: 'medium', count: 2 },
  { skill: 'application', difficulty: 'hard', count: 1 },
  { skill: 'reasoning', difficulty: 'hard', count: 1 },
]

function shuffled<T>(values: readonly T[], random: () => number): T[] {
  const next = [...values]
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1))
    ;[next[index], next[swapIndex]] = [next[swapIndex]!, next[index]!]
  }
  return next
}

export function selectTriangularPyramidAssessment(random: () => number = Math.random): AssessmentQuestion[] {
  const selected = STANDARD_SLOTS.flatMap((slot) => shuffled(
    TRIANGULAR_PYRAMID_QUESTION_BANK.filter((question) => question.skill === slot.skill && question.difficulty === slot.difficulty),
    random,
  ).slice(0, slot.count))
  if (selected.length !== 10) throw new Error('Triangular pyramid assessment bank does not satisfy the standard blueprint.')
  return shuffled(selected, random).map((question) => ({ ...question, options: shuffled(question.options, random) }))
}
