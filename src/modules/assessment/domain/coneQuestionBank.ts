import type { AssessmentQuestion, AssessmentSkill, QuestionDifficulty } from './question'

type ConeQuestion = AssessmentQuestion & {
  type: 'choice'
  options: string[]
  explanation: string
  difficulty: QuestionDifficulty
  skill: AssessmentSkill
}

function choice(input: Omit<ConeQuestion, 'type' | 'topic' | 'hint'> & { topic?: ConeQuestion['topic'] }): ConeQuestion {
  return {
    ...input,
    type: 'choice',
    topic: input.topic ?? (input.skill === 'recognition' ? 'recognition' : input.skill === 'structure' ? 'objects' : input.skill === 'formula' ? 'formulas' : 'custom'),
    hint: 'Phân biệt bán kính R, chiều cao h, đường sinh l và hệ số một phần ba trước khi chọn.',
  }
}

export const CONE_QUESTION_BANK: readonly ConeQuestion[] = [
  choice({ id: 'cone-rec-01', skill: 'recognition', difficulty: 'easy', prompt: 'Mặt đáy của hình nón là hình gì?', options: ['Hình tròn', 'Hình tam giác', 'Hình chữ nhật', 'Hình quạt'], answer: 'Hình tròn', explanation: 'Hình nón có một mặt đáy là hình tròn; hình quạt chỉ xuất hiện khi trải mặt xung quanh.' }),
  choice({ id: 'cone-rec-02', skill: 'recognition', difficulty: 'easy', prompt: 'Khi trải phẳng mặt xung quanh của hình nón, ta được hình gì?', options: ['Một hình quạt', 'Một hình chữ nhật', 'Hai hình tròn', 'Một hình thang'], answer: 'Một hình quạt', explanation: 'Mặt xung quanh cong của hình nón triển khai thành một hình quạt có bán kính bằng đường sinh l.' }),
  choice({ id: 'cone-struct-01', skill: 'structure', difficulty: 'easy', prompt: 'Đoạn nào là đường cao của hình nón đỉnh S, đáy tâm O?', options: ['SO', 'SA', 'OA', 'AB'], answer: 'SO', explanation: 'SO đi từ đỉnh S đến tâm đáy O và vuông góc với mặt đáy, nên SO = h là đường cao.' }),
  choice({ id: 'cone-struct-02', skill: 'structure', difficulty: 'medium', prompt: 'Khẳng định nào đúng về OA, SO và SA?', options: ['OA = R, SO = h, SA = l', 'OA = h, SO = l, SA = R', 'OA = l, SO = R, SA = h', 'Cả ba đoạn đều bằng R'], answer: 'OA = R, SO = h, SA = l', explanation: 'OA là bán kính đáy R; SO là chiều cao h; SA là một đường sinh có độ dài l.' }),
  choice({ id: 'cone-formula-01', skill: 'formula', difficulty: 'easy', prompt: 'Công thức diện tích xung quanh của hình nón là gì?', options: ['Sxq = πRl', 'Sxq = 2πRh', 'Sxq = πR²h', 'Sxq = (1/3)πRl'], answer: 'Sxq = πRl', explanation: 'Diện tích hình quạt triển khai của mặt xung quanh bằng π nhân bán kính đáy R nhân đường sinh l.' }),
  choice({ id: 'cone-formula-02', skill: 'formula', difficulty: 'easy', prompt: 'Công thức thể tích của hình nón là gì?', options: ['V = (1/3)πR²h', 'V = πR²h', 'V = πRlh', 'V = (1/3)πRl'], answer: 'V = (1/3)πR²h', explanation: 'Hình nón có thể tích bằng một phần ba thể tích hình trụ cùng đáy và cùng chiều cao.' }),
  choice({ id: 'cone-formula-03', skill: 'formula', difficulty: 'medium', prompt: 'Trong hình nón tròn xoay, nếu biết R và h thì tính đường sinh l bằng công thức nào?', options: ['l = √(R² + h²)', 'l = R + h', 'l = √(h² − R²)', 'l = Rh'], answer: 'l = √(R² + h²)', explanation: 'Tam giác SOA vuông tại O nên theo định lý Pythagore: l² = R² + h².' }),
  choice({ id: 'cone-calc-01', skill: 'calculation', difficulty: 'medium', prompt: 'Hình nón có R = 3 cm và l = 5 cm. Diện tích xung quanh bằng bao nhiêu?', options: ['15π cm²', '8π cm²', '30π cm²', '45π cm²'], answer: '15π cm²', explanation: 'Sxq = πRl = π × 3 × 5 = 15π cm², xấp xỉ 47,1 cm².' }),
  choice({ id: 'cone-calc-02', skill: 'calculation', difficulty: 'medium', prompt: 'Hình nón có R = 3 cm và h = 4 cm. Thể tích bằng bao nhiêu?', options: ['12π cm³', '36π cm³', '9π cm³', '4π cm³'], answer: '12π cm³', explanation: 'V = (1/3)πR²h = (1/3)π × 3² × 4 = 12π cm³.' }),
  choice({ id: 'cone-app-01', skill: 'application', difficulty: 'hard', prompt: 'Một chiếc nón dạng hình nón có đường kính đáy 12 cm và đường sinh 10 cm. Diện tích vật liệu làm mặt xung quanh là bao nhiêu?', options: ['60π cm²', '120π cm²', '36π cm²', '100π cm²'], answer: '60π cm²', explanation: 'Bán kính R = 12 ÷ 2 = 6 cm. Vì vậy Sxq = π × 6 × 10 = 60π cm².' }),
  choice({ id: 'cone-reason-01', skill: 'reasoning', difficulty: 'hard', prompt: 'Giữ nguyên chiều cao và tăng bán kính đáy gấp đôi. Thể tích hình nón thay đổi thế nào?', options: ['Tăng gấp bốn', 'Tăng gấp đôi', 'Tăng gấp ba', 'Không đổi'], answer: 'Tăng gấp bốn', explanation: 'V = (1/3)πR²h. Khi R tăng gấp đôi, R² tăng gấp bốn còn h không đổi.' }),
  choice({ id: 'cone-reason-02', skill: 'reasoning', difficulty: 'hard', prompt: 'Một hình nón và một hình trụ có cùng bán kính đáy, cùng chiều cao. Thể tích hình trụ gấp mấy lần thể tích hình nón?', options: ['Gấp 3 lần', 'Gấp 2 lần', 'Gấp 4 lần', 'Bằng nhau'], answer: 'Gấp 3 lần', explanation: 'Vnón = (1/3)Vtrụ, vì vậy hình trụ có thể tích gấp ba lần hình nón cùng đáy và chiều cao.' }),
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

export function selectConeAssessment(random: () => number = Math.random): AssessmentQuestion[] {
  const selected = STANDARD_SLOTS.flatMap((slot) => shuffled(
    CONE_QUESTION_BANK.filter((question) => question.skill === slot.skill && question.difficulty === slot.difficulty),
    random,
  ).slice(0, slot.count))
  if (selected.length !== 10) throw new Error('Cone assessment bank does not satisfy the standard blueprint.')
  return shuffled(selected, random).map((question) => ({ ...question, options: shuffled(question.options, random) }))
}
