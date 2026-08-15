import type { AssessmentQuestion, AssessmentSkill, QuestionDifficulty } from './question'

type CylinderQuestion = AssessmentQuestion & {
  type: 'choice'
  options: string[]
  explanation: string
  difficulty: QuestionDifficulty
  skill: AssessmentSkill
}

function choice(input: Omit<CylinderQuestion, 'type' | 'topic' | 'hint'> & { topic?: CylinderQuestion['topic'] }): CylinderQuestion {
  return {
    ...input,
    type: 'choice',
    topic: input.topic ?? (input.skill === 'recognition' ? 'recognition' : input.skill === 'structure' ? 'objects' : input.skill === 'formula' ? 'formulas' : 'custom'),
    hint: 'Đối chiếu hai đáy tròn, bán kính R, chiều cao h và công thức trước khi chọn.',
  }
}

export const CYLINDER_QUESTION_BANK: readonly CylinderQuestion[] = [
  choice({ id: 'cylinder-rec-01', skill: 'recognition', difficulty: 'easy', prompt: 'Hai mặt đáy của một hình trụ có đặc điểm nào?', options: ['Là hai hình tròn bằng nhau và song song', 'Là hai hình vuông bằng nhau', 'Là hai tam giác cân', 'Là hai hình tròn có bán kính khác nhau'], answer: 'Là hai hình tròn bằng nhau và song song', explanation: 'Hình trụ có hai đáy là hai hình tròn bằng nhau nằm trên hai mặt phẳng song song.' }),
  choice({ id: 'cylinder-rec-02', skill: 'recognition', difficulty: 'easy', prompt: 'Trong mô hình hình trụ, O và O′ biểu thị gì?', options: ['Tâm của hai mặt đáy', 'Hai đỉnh của hình trụ', 'Trung điểm của hai đường sinh', 'Hai điểm bất kỳ trên mặt cong'], answer: 'Tâm của hai mặt đáy', explanation: 'O và O′ là tâm của hai hình tròn đáy; đoạn OO′ là chiều cao của hình trụ.' }),
  choice({ id: 'cylinder-struct-01', skill: 'structure', difficulty: 'easy', prompt: 'Hình trụ có bao nhiêu đỉnh và bao nhiêu cạnh của đa diện?', options: ['0 đỉnh, 0 cạnh', '2 đỉnh, 1 cạnh', '0 đỉnh, 2 cạnh', '2 đỉnh, 2 cạnh'], answer: '0 đỉnh, 0 cạnh', explanation: 'Hình trụ không phải đa diện nên không có đỉnh hay cạnh thẳng của đa diện. Hai đường tròn đáy là đường biên cong, không được tính là cạnh đa diện.' }),
  choice({ id: 'cylinder-struct-02', skill: 'structure', difficulty: 'medium', prompt: 'Khẳng định nào mô tả đúng các đoạn AB, CD và OO′?', options: ['AB, CD là đường sinh; OO′ là chiều cao', 'AB, CD là bán kính; OO′ là đường kính', 'AB, CD là cạnh; OO′ là đường sinh', 'Cả ba đoạn đều là bán kính'], answer: 'AB, CD là đường sinh; OO′ là chiều cao', explanation: 'AB và CD là các đường sinh song song, bằng nhau; OO′ vuông góc với hai đáy và có độ dài h.' }),
  choice({ id: 'cylinder-formula-01', skill: 'formula', difficulty: 'easy', prompt: 'Công thức diện tích xung quanh của hình trụ là gì?', options: ['Sxq = 2πRh', 'Sxq = πR²h', 'Sxq = 2πR²', 'Sxq = πRh²'], answer: 'Sxq = 2πRh', explanation: 'Khai triển mặt xung quanh được hình chữ nhật có chiều dài 2πR và chiều rộng h, nên Sxq = 2πRh.' }),
  choice({ id: 'cylinder-formula-02', skill: 'formula', difficulty: 'easy', prompt: 'Công thức thể tích của hình trụ là gì?', options: ['V = πR²h', 'V = 2πRh', 'V = (1/3)πR²h', 'V = πRh²'], answer: 'V = πR²h', explanation: 'Thể tích bằng diện tích đáy πR² nhân chiều cao h.' }),
  choice({ id: 'cylinder-formula-03', skill: 'formula', difficulty: 'medium', prompt: 'Trong công thức Sxq = 2πRh, tích 2πR biểu thị đại lượng nào?', options: ['Chu vi một mặt đáy', 'Diện tích một mặt đáy', 'Đường kính đáy', 'Thể tích hình trụ'], answer: 'Chu vi một mặt đáy', explanation: 'Khi trải mặt cong, chiều dài hình chữ nhật đúng bằng chu vi đường tròn đáy C = 2πR.' }),
  choice({ id: 'cylinder-calc-01', skill: 'calculation', difficulty: 'medium', prompt: 'Hình trụ có R = 3 cm, h = 5 cm. Diện tích xung quanh bằng bao nhiêu?', options: ['30π cm²', '15π cm²', '45π cm²', '90π cm²'], answer: '30π cm²', explanation: 'Sxq = 2πRh = 2π × 3 × 5 = 30π cm², xấp xỉ 94,2 cm².' }),
  choice({ id: 'cylinder-calc-02', skill: 'calculation', difficulty: 'medium', prompt: 'Hình trụ có R = 4 cm, h = 10 cm. Thể tích bằng bao nhiêu?', options: ['160π cm³', '40π cm³', '80π cm³', '320π cm³'], answer: '160π cm³', explanation: 'V = πR²h = π × 4² × 10 = 160π cm³, xấp xỉ 502,4 cm³.' }),
  choice({ id: 'cylinder-app-01', skill: 'application', difficulty: 'hard', prompt: 'Một lon hình trụ có đường kính đáy 10 cm và chiều cao 8 cm. Thể tích của lon bằng bao nhiêu?', options: ['200π cm³', '800π cm³', '400π cm³', '80π cm³'], answer: '200π cm³', explanation: 'Bán kính R = 10 ÷ 2 = 5 cm. Vì vậy V = π × 5² × 8 = 200π cm³.' }),
  choice({ id: 'cylinder-reason-01', skill: 'reasoning', difficulty: 'hard', prompt: 'Giữ nguyên chiều cao và tăng bán kính đáy gấp đôi. Thể tích hình trụ thay đổi thế nào?', options: ['Tăng gấp bốn', 'Tăng gấp đôi', 'Tăng gấp ba', 'Không đổi'], answer: 'Tăng gấp bốn', explanation: 'V = πR²h. Khi R tăng gấp đôi thì R² tăng gấp 2² = 4 lần, còn h không đổi.' }),
  choice({ id: 'cylinder-reason-02', skill: 'reasoning', difficulty: 'hard', prompt: 'Giữ nguyên bán kính và tăng chiều cao gấp đôi. Diện tích xung quanh và thể tích thay đổi thế nào?', options: ['Cả hai đều tăng gấp đôi', 'Cả hai đều tăng gấp bốn', 'Sxq không đổi, V tăng gấp đôi', 'Sxq tăng gấp đôi, V tăng gấp bốn'], answer: 'Cả hai đều tăng gấp đôi', explanation: 'Cả Sxq = 2πRh và V = πR²h đều tỉ lệ thuận với h khi bán kính R không đổi.' }),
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

export function selectCylinderAssessment(random: () => number = Math.random): AssessmentQuestion[] {
  const selected = STANDARD_SLOTS.flatMap((slot) => shuffled(
    CYLINDER_QUESTION_BANK.filter((question) => question.skill === slot.skill && question.difficulty === slot.difficulty),
    random,
  ).slice(0, slot.count))
  if (selected.length !== 10) throw new Error('Cylinder assessment bank does not satisfy the standard blueprint.')
  return shuffled(selected, random).map((question) => ({ ...question, options: shuffled(question.options, random) }))
}
