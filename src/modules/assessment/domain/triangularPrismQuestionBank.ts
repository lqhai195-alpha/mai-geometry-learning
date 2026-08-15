import type { AssessmentQuestion, AssessmentSkill, QuestionDifficulty } from './question'

type TriangularPrismQuestion = AssessmentQuestion & {
  type: 'choice'
  options: string[]
  explanation: string
  difficulty: QuestionDifficulty
  skill: AssessmentSkill
}

function choice(input: Omit<TriangularPrismQuestion, 'type' | 'topic' | 'hint'> & { topic?: TriangularPrismQuestion['topic'] }): TriangularPrismQuestion {
  return {
    ...input,
    type: 'choice',
    topic: input.topic ?? (input.skill === 'recognition' ? 'recognition' : input.skill === 'structure' ? 'objects' : input.skill === 'formula' ? 'formulas' : 'custom'),
    hint: 'Đối chiếu mô hình, công thức và đơn vị trước khi chọn.',
  }
}

export const TRIANGULAR_PRISM_QUESTION_BANK: readonly TriangularPrismQuestion[] = [
  choice({ id: 'tri-prism-rec-01', skill: 'recognition', difficulty: 'easy', prompt: 'Lăng trụ đứng tam giác có bao nhiêu mặt?', options: ['3 mặt', '4 mặt', '5 mặt', '6 mặt'], answer: '5 mặt', explanation: 'Có hai mặt đáy tam giác và ba mặt bên hình chữ nhật.' }),
  choice({ id: 'tri-prism-rec-02', skill: 'recognition', difficulty: 'easy', prompt: 'Hai mặt đáy của lăng trụ đứng tam giác có quan hệ nào?', options: ['Bằng nhau và song song', 'Vuông góc và khác nhau', 'Chỉ chung một cạnh', 'Luôn là hình vuông'], answer: 'Bằng nhau và song song', explanation: 'Hai đáy là hai tam giác bằng nhau nằm trên hai mặt phẳng song song.' }),
  choice({ id: 'tri-prism-rec-03', skill: 'recognition', difficulty: 'easy', prompt: 'Các mặt bên của lăng trụ đứng tam giác là hình gì?', options: ['Hình tròn', 'Hình chữ nhật', 'Hình vuông bắt buộc', 'Tam giác'], answer: 'Hình chữ nhật', explanation: 'Lăng trụ đứng có các cạnh bên vuông góc với đáy nên mặt bên là hình chữ nhật.' }),
  choice({ id: 'tri-prism-struct-01', skill: 'structure', difficulty: 'easy', prompt: 'Lăng trụ đứng tam giác có bao nhiêu đỉnh?', options: ['5 đỉnh', '6 đỉnh', '8 đỉnh', '9 đỉnh'], answer: '6 đỉnh', explanation: 'Mỗi tam giác đáy có ba đỉnh, tổng cộng sáu đỉnh.' }),
  choice({ id: 'tri-prism-struct-02', skill: 'structure', difficulty: 'medium', prompt: 'Lăng trụ đứng tam giác có bao nhiêu cạnh?', options: ['6 cạnh', '8 cạnh', '9 cạnh', '12 cạnh'], answer: '9 cạnh', explanation: 'Có 3 cạnh ở mỗi đáy và 3 cạnh bên: 3 + 3 + 3 = 9.' }),
  choice({ id: 'tri-prism-formula-01', skill: 'formula', difficulty: 'easy', prompt: 'Công thức thể tích lăng trụ đứng tam giác là gì?', options: ['V = Sđáy × h', 'V = Cđáy × h', 'V = Sđáy + h', 'V = (1/3)Sđáy h'], answer: 'V = Sđáy × h', explanation: 'Thể tích lăng trụ bằng diện tích đáy nhân chiều cao.' }),
  choice({ id: 'tri-prism-formula-02', skill: 'formula', difficulty: 'easy', prompt: 'Công thức diện tích xung quanh là gì?', options: ['Sxq = Cđáy × h', 'Sxq = 2Sđáy', 'Sxq = Sđáy × h', 'Sxq = Cđáy + h'], answer: 'Sxq = Cđáy × h', explanation: 'Ba mặt bên ghép lại thành hình chữ nhật có chiều dài là chu vi đáy.' }),
  choice({ id: 'tri-prism-formula-03', skill: 'formula', difficulty: 'medium', prompt: 'Diện tích toàn phần của lăng trụ đứng tam giác được tính thế nào?', options: ['Stp = Sxq + 2Sđáy', 'Stp = Sxq + Sđáy', 'Stp = Cđáy × h', 'Stp = 2Sxq + Sđáy'], answer: 'Stp = Sxq + 2Sđáy', explanation: 'Có một diện tích xung quanh và hai mặt đáy bằng nhau.' }),
  choice({ id: 'tri-prism-calc-01', skill: 'calculation', difficulty: 'medium', prompt: 'Một lăng trụ có Sđáy = 12 cm² và h = 5 cm. Thể tích bằng bao nhiêu?', options: ['17 cm³', '30 cm³', '60 cm³', '120 cm³'], answer: '60 cm³', explanation: 'V = 12 × 5 = 60 cm³.' }),
  choice({ id: 'tri-prism-calc-02', skill: 'calculation', difficulty: 'medium', prompt: 'Một lăng trụ có Cđáy = 18 cm và h = 10 cm. Diện tích xung quanh bằng bao nhiêu?', options: ['28 cm²', '90 cm²', '180 cm²', '360 cm²'], answer: '180 cm²', explanation: 'Sxq = 18 × 10 = 180 cm².' }),
  choice({ id: 'tri-prism-app-01', skill: 'application', difficulty: 'hard', prompt: 'Một hộp quà có Sxq = 96 cm² và Sđáy = 15 cm². Stp bằng bao nhiêu?', options: ['111 cm²', '126 cm²', '141 cm²', '192 cm²'], answer: '126 cm²', explanation: 'Stp = 96 + 2 × 15 = 126 cm².' }),
  choice({ id: 'tri-prism-reason-01', skill: 'reasoning', difficulty: 'hard', prompt: 'Nếu chiều cao lăng trụ tăng gấp đôi và đáy giữ nguyên, thể tích thay đổi thế nào?', options: ['Không đổi', 'Tăng gấp đôi', 'Tăng gấp bốn', 'Giảm một nửa'], answer: 'Tăng gấp đôi', explanation: 'V = Sđáy × h nên V tỉ lệ thuận với h.' }),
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
  for (let index = next.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1))
    ;[next[index], next[swapIndex]] = [next[swapIndex]!, next[index]!]
  }
  return next
}

export function selectTriangularPrismAssessment(random: () => number = Math.random): AssessmentQuestion[] {
  const selected = STANDARD_SLOTS.flatMap((slot) => shuffled(
    TRIANGULAR_PRISM_QUESTION_BANK.filter((question) => question.skill === slot.skill && question.difficulty === slot.difficulty),
    random,
  ).slice(0, slot.count))
  if (selected.length !== 10) throw new Error('Triangular prism assessment bank does not satisfy the standard blueprint.')
  return shuffled(selected, random).map((question) => ({ ...question, options: shuffled(question.options, random) }))
}
