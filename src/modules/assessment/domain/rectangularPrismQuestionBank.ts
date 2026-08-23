import type { AssessmentQuestion, AssessmentSkill, QuestionDifficulty } from './question'

type RectangularPrismQuestion = AssessmentQuestion & {
  type: 'choice'
  options: string[]
  explanation: string
  difficulty: QuestionDifficulty
  skill: AssessmentSkill
}

function choice(input: Omit<RectangularPrismQuestion, 'type' | 'topic' | 'hint'> & { topic?: RectangularPrismQuestion['topic'] }): RectangularPrismQuestion {
  return {
    ...input,
    type: 'choice',
    topic: input.topic ?? (input.skill === 'recognition' ? 'recognition' : input.skill === 'structure' ? 'objects' : input.skill === 'formula' ? 'formulas' : 'custom'),
    hint: 'Đối chiếu mô hình, công thức và đơn vị trước khi chọn.',
  }
}

export const RECTANGULAR_PRISM_QUESTION_BANK: readonly RectangularPrismQuestion[] = [
  choice({ id: 'cuboid-rec-01', skill: 'recognition', difficulty: 'easy', prompt: 'Hình hộp chữ nhật có bao nhiêu mặt?', options: ['4 mặt', '5 mặt', '6 mặt', '8 mặt'], answer: '6 mặt', explanation: 'Hình hộp chữ nhật có sáu mặt đều là hình chữ nhật.' }),
  choice({ id: 'cuboid-rec-02', skill: 'recognition', difficulty: 'easy', prompt: 'Các mặt đối diện của hình hộp chữ nhật có quan hệ nào?', options: ['Song song và bằng nhau', 'Luôn cắt nhau', 'Chỉ chung một đỉnh', 'Không liên quan'], answer: 'Song song và bằng nhau', explanation: 'Mỗi cặp mặt đối diện song song và bằng nhau.' }),
  choice({ id: 'cuboid-rec-03', skill: 'recognition', difficulty: 'easy', prompt: 'Vật nào thường có dạng hình hộp chữ nhật?', options: ['Lon nước', 'Quả bóng', 'Hộp sữa', 'Đĩa tròn'], answer: 'Hộp sữa', explanation: 'Hộp sữa là ví dụ gần gũi của hình hộp chữ nhật.' }),
  choice({ id: 'cuboid-struct-01', skill: 'structure', difficulty: 'easy', prompt: 'Hình hộp chữ nhật có bao nhiêu đỉnh?', options: ['4 đỉnh', '6 đỉnh', '8 đỉnh', '12 đỉnh'], answer: '8 đỉnh', explanation: 'Có bốn đỉnh ở mỗi đáy, tổng cộng tám đỉnh.' }),
  choice({ id: 'cuboid-struct-02', skill: 'structure', difficulty: 'medium', prompt: 'Cạnh AA′ của hình hộp chữ nhật biểu diễn đại lượng nào?', options: ['Chiều dài a', 'Chiều rộng b', 'Chiều cao c', 'Đường chéo d'], answer: 'Chiều cao c', explanation: 'Các cạnh bên AA′, BB′, CC′, DD′ biểu diễn chiều cao c.' }),
  choice({ id: 'cuboid-formula-01', skill: 'formula', difficulty: 'easy', prompt: 'Công thức thể tích hình hộp chữ nhật là gì?', options: ['V = a + b + c', 'V = 2(a+b)c', 'V = abc', 'V = 2(ab+bc+ac)'], answer: 'V = abc', explanation: 'Thể tích bằng diện tích đáy ab nhân chiều cao c.' }),
  choice({ id: 'cuboid-formula-02', skill: 'formula', difficulty: 'easy', prompt: 'Công thức diện tích xung quanh hình hộp chữ nhật là gì?', options: ['Sxq = ab', 'Sxq = 2(a+b)c', 'Sxq = abc', 'Sxq = 2(ab+bc+ac)'], answer: 'Sxq = 2(a+b)c', explanation: 'Diện tích xung quanh bằng chu vi đáy nhân chiều cao c.' }),
  choice({ id: 'cuboid-formula-03', skill: 'formula', difficulty: 'medium', prompt: 'Công thức diện tích toàn phần là gì?', options: ['Stp = 2(ab+bc+ac)', 'Stp = 2(a+b)c', 'Stp = abc', 'Stp = a+b+c'], answer: 'Stp = 2(ab+bc+ac)', explanation: 'Có ba cặp mặt đối diện: ab, bc và ac.' }),
  choice({ id: 'cuboid-calc-01', skill: 'calculation', difficulty: 'medium', prompt: 'Hình hộp chữ nhật có a = 6 cm, b = 4 cm, c = 3 cm. Thể tích bằng bao nhiêu?', options: ['13 cm³', '24 cm³', '72 cm³', '144 cm³'], answer: '72 cm³', explanation: 'V = 6 × 4 × 3 = 72 cm³.' }),
  choice({ id: 'cuboid-calc-02', skill: 'calculation', difficulty: 'medium', prompt: 'Hình hộp chữ nhật có a = 10 cm, b = 6 cm, c = 8 cm. Diện tích xung quanh bằng bao nhiêu?', options: ['128 cm²', '256 cm²', '480 cm²', '960 cm²'], answer: '256 cm²', explanation: 'Sxq = 2(10 + 6) × 8 = 256 cm².' }),
  choice({ id: 'cuboid-app-01', skill: 'application', difficulty: 'hard', prompt: 'Một thùng dài 8 cm, rộng 5 cm, cao 3 cm được bọc kín. Diện tích bìa là bao nhiêu?', options: ['79 cm²', '158 cm²', '240 cm²', '480 cm²'], answer: '158 cm²', explanation: 'Stp = 2(8×5 + 5×3 + 8×3) = 158 cm².' }),
  choice({ id: 'cuboid-reason-01', skill: 'reasoning', difficulty: 'hard', prompt: 'Nếu chỉ tăng chiều cao c gấp đôi, thể tích thay đổi thế nào?', options: ['Không đổi', 'Tăng gấp đôi', 'Tăng gấp bốn', 'Tăng gấp tám'], answer: 'Tăng gấp đôi', explanation: 'V = abc nên khi c tăng gấp đôi, V cũng tăng gấp đôi.' }),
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

export function selectRectangularPrismAssessment(random: () => number = Math.random): AssessmentQuestion[] {
  const selected = STANDARD_SLOTS.flatMap((slot) => shuffled(
    RECTANGULAR_PRISM_QUESTION_BANK.filter((question) => question.skill === slot.skill && question.difficulty === slot.difficulty),
    random,
  ).slice(0, slot.count))
  if (selected.length !== 10) throw new Error('Rectangular prism assessment bank does not satisfy the standard blueprint.')
  return shuffled(selected, random).map((question) => ({
    ...question,
    options: shuffled(question.options, random),
  }))
}
