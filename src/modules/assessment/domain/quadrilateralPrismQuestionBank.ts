import type { AssessmentQuestion, AssessmentSkill, QuestionDifficulty } from './question'

type QuadrilateralPrismQuestion = AssessmentQuestion & {
  type: 'choice'
  options: string[]
  explanation: string
  difficulty: QuestionDifficulty
  skill: AssessmentSkill
}

function choice(input: Omit<QuadrilateralPrismQuestion, 'type' | 'topic' | 'hint'> & { topic?: QuadrilateralPrismQuestion['topic'] }): QuadrilateralPrismQuestion {
  return {
    ...input,
    type: 'choice',
    topic: input.topic ?? (input.skill === 'recognition' ? 'recognition' : input.skill === 'structure' ? 'objects' : input.skill === 'formula' ? 'formulas' : 'custom'),
    hint: 'Đối chiếu mô hình, công thức và đơn vị trước khi chọn.',
  }
}

export const QUADRILATERAL_PRISM_QUESTION_BANK: readonly QuadrilateralPrismQuestion[] = [
  choice({ id: 'quad-prism-rec-01', skill: 'recognition', difficulty: 'easy', prompt: 'Lăng trụ đứng tứ giác có bao nhiêu mặt?', options: ['4 mặt', '5 mặt', '6 mặt', '8 mặt'], answer: '6 mặt', explanation: 'Có hai mặt đáy tứ giác và bốn mặt bên hình chữ nhật.' }),
  choice({ id: 'quad-prism-rec-02', skill: 'recognition', difficulty: 'easy', prompt: 'Hai mặt đáy của lăng trụ đứng tứ giác có quan hệ nào?', options: ['Bằng nhau và song song', 'Vuông góc với nhau', 'Chung mọi cạnh', 'Luôn là hình vuông'], answer: 'Bằng nhau và song song', explanation: 'Hai đáy là hai tứ giác bằng nhau nằm trên hai mặt phẳng song song.' }),
  choice({ id: 'quad-prism-rec-03', skill: 'recognition', difficulty: 'easy', prompt: 'Các mặt bên của lăng trụ đứng tứ giác là hình gì?', options: ['Hình chữ nhật', 'Hình tròn', 'Tam giác đều', 'Hình vuông bắt buộc'], answer: 'Hình chữ nhật', explanation: 'Vì lăng trụ đứng có cạnh bên vuông góc với đáy nên các mặt bên là hình chữ nhật.' }),
  choice({ id: 'quad-prism-struct-01', skill: 'structure', difficulty: 'easy', prompt: 'Lăng trụ đứng tứ giác có bao nhiêu đỉnh?', options: ['6 đỉnh', '8 đỉnh', '10 đỉnh', '12 đỉnh'], answer: '8 đỉnh', explanation: 'Mỗi tứ giác đáy có bốn đỉnh, tổng cộng tám đỉnh.' }),
  choice({ id: 'quad-prism-struct-02', skill: 'structure', difficulty: 'medium', prompt: 'Lăng trụ đứng tứ giác có bao nhiêu cạnh?', options: ['8 cạnh', '10 cạnh', '12 cạnh', '16 cạnh'], answer: '12 cạnh', explanation: 'Có 4 cạnh ở mỗi đáy và 4 cạnh bên: 4 + 4 + 4 = 12.' }),
  choice({ id: 'quad-prism-formula-01', skill: 'formula', difficulty: 'easy', prompt: 'Công thức diện tích xung quanh của lăng trụ đứng tứ giác là gì?', options: ['Sxq = Cđáy × h', 'Sxq = Sđáy × h', 'Sxq = Cđáy + h', 'Sxq = 2Sđáy'], answer: 'Sxq = Cđáy × h', explanation: 'Tổng diện tích bốn mặt bên bằng chu vi đáy nhân chiều cao.' }),
  choice({ id: 'quad-prism-formula-02', skill: 'formula', difficulty: 'easy', prompt: 'Công thức thể tích lăng trụ đứng tứ giác là gì?', options: ['V = Sđáy × h', 'V = Cđáy × h', 'V = (1/3)Sđáy h', 'V = Sđáy + h'], answer: 'V = Sđáy × h', explanation: 'Thể tích mọi lăng trụ đứng bằng diện tích đáy nhân chiều cao.' }),
  choice({ id: 'quad-prism-formula-03', skill: 'formula', difficulty: 'medium', prompt: 'Công thức diện tích toàn phần là gì?', options: ['Stp = Sxq + 2Sđáy', 'Stp = Sxq + Sđáy', 'Stp = 2Sxq + Sđáy', 'Stp = Cđáy × h'], answer: 'Stp = Sxq + 2Sđáy', explanation: 'Diện tích toàn phần gồm diện tích xung quanh và hai mặt đáy bằng nhau.' }),
  choice({ id: 'quad-prism-calc-01', skill: 'calculation', difficulty: 'medium', prompt: 'Một lăng trụ có Sđáy = 26 cm² và h = 6 cm. Thể tích bằng bao nhiêu?', options: ['32 cm³', '78 cm³', '156 cm³', '312 cm³'], answer: '156 cm³', explanation: 'V = 26 × 6 = 156 cm³.' }),
  choice({ id: 'quad-prism-calc-02', skill: 'calculation', difficulty: 'medium', prompt: 'Một lăng trụ có Cđáy = 22 cm và h = 7 cm. Diện tích xung quanh bằng bao nhiêu?', options: ['29 cm²', '77 cm²', '154 cm²', '308 cm²'], answer: '154 cm²', explanation: 'Sxq = 22 × 7 = 154 cm².' }),
  choice({ id: 'quad-prism-app-01', skill: 'application', difficulty: 'hard', prompt: 'Một lăng trụ có Sxq = 154 cm² và Sđáy = 18 cm². Diện tích toàn phần bằng bao nhiêu?', options: ['172 cm²', '190 cm²', '308 cm²', '342 cm²'], answer: '190 cm²', explanation: 'Stp = 154 + 2 × 18 = 190 cm².' }),
  choice({ id: 'quad-prism-reason-01', skill: 'reasoning', difficulty: 'hard', prompt: 'Nếu giữ nguyên đáy và tăng chiều cao lăng trụ gấp ba, thể tích thay đổi thế nào?', options: ['Không đổi', 'Tăng gấp đôi', 'Tăng gấp ba', 'Tăng gấp chín'], answer: 'Tăng gấp ba', explanation: 'V = Sđáy × h nên thể tích tỉ lệ thuận với chiều cao lăng trụ.' }),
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

export function selectQuadrilateralPrismAssessment(random: () => number = Math.random): AssessmentQuestion[] {
  const selected = STANDARD_SLOTS.flatMap((slot) => shuffled(
    QUADRILATERAL_PRISM_QUESTION_BANK.filter((question) => question.skill === slot.skill && question.difficulty === slot.difficulty),
    random,
  ).slice(0, slot.count))
  if (selected.length !== 10) throw new Error('Quadrilateral prism assessment bank does not satisfy the standard blueprint.')
  return shuffled(selected, random).map((question) => ({ ...question, options: shuffled(question.options, random) }))
}
