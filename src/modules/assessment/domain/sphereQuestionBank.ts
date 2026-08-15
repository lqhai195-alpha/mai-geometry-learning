import type { AssessmentQuestion, AssessmentSkill, QuestionDifficulty } from './question'

type SphereQuestion = AssessmentQuestion & {
  type: 'choice'
  options: string[]
  explanation: string
  difficulty: QuestionDifficulty
  skill: AssessmentSkill
}

function choice(input: Omit<SphereQuestion, 'type' | 'topic' | 'hint'> & { topic?: SphereQuestion['topic'] }): SphereQuestion {
  return {
    ...input,
    type: 'choice',
    topic: input.topic ?? (input.skill === 'recognition' ? 'recognition' : input.skill === 'structure' ? 'objects' : input.skill === 'formula' ? 'formulas' : 'custom'),
    hint: 'Phân biệt mặt cầu với hình cầu, bán kính R với đường kính 2R và kiểm tra số mũ trước khi chọn.',
  }
}

export const SPHERE_QUESTION_BANK: readonly SphereQuestion[] = [
  choice({ id: 'sphere-rec-01', skill: 'recognition', difficulty: 'easy', prompt: 'Khi quay nửa đường tròn quanh đường kính AB cố định, ta được gì?', options: ['Một mặt cầu', 'Một hình cầu', 'Một hình trụ', 'Một hình nón'], answer: 'Một mặt cầu', explanation: 'Nửa đường tròn là đường biên. Khi đường biên quay quanh AB, nó tạo ra bề mặt cong gọi là mặt cầu.' }),
  choice({ id: 'sphere-rec-02', skill: 'recognition', difficulty: 'easy', prompt: 'Phát biểu nào phân biệt đúng mặt cầu và hình cầu?', options: ['Mặt cầu là bề mặt; hình cầu gồm bề mặt và phần bên trong', 'Mặt cầu có thể tích còn hình cầu không có', 'Hai khái niệm hoàn toàn giống nhau', 'Hình cầu chỉ là một đường tròn'], answer: 'Mặt cầu là bề mặt; hình cầu gồm bề mặt và phần bên trong', explanation: 'Mặt cầu là lớp biên cong; hình cầu là khối gồm cả mặt cầu và toàn bộ phần không gian bên trong.' }),
  choice({ id: 'sphere-struct-01', skill: 'structure', difficulty: 'easy', prompt: 'Hình cầu có bao nhiêu đỉnh và bao nhiêu cạnh?', options: ['0 đỉnh, 0 cạnh', '1 đỉnh, 0 cạnh', '0 đỉnh, 1 cạnh', '2 đỉnh, 1 cạnh'], answer: '0 đỉnh, 0 cạnh', explanation: 'Hình cầu có bề mặt cong liên tục, không có đỉnh và không có cạnh như đa diện.' }),
  choice({ id: 'sphere-struct-02', skill: 'structure', difficulty: 'medium', prompt: 'Cho O là tâm, A và B là hai điểm đối nhau trên mặt cầu, M là một điểm khác trên mặt cầu. Khẳng định nào đúng?', options: ['OA = OB = OM = R và AB = 2R', 'OA = AB = R và OM = 2R', 'OA = OB = AB = 2R', 'OM = R² và AB = R'], answer: 'OA = OB = OM = R và AB = 2R', explanation: 'Mọi đoạn nối tâm với một điểm trên mặt cầu đều là bán kính R; đường kính AB đi qua tâm nên dài 2R.' }),
  choice({ id: 'sphere-formula-01', skill: 'formula', difficulty: 'easy', prompt: 'Công thức diện tích mặt cầu bán kính R là gì?', options: ['S = 4πR²', 'S = πR²', 'S = 2πR', 'S = (4/3)πR³'], answer: 'S = 4πR²', explanation: 'Diện tích mặt cầu bằng bốn lần diện tích hình tròn có cùng bán kính: S = 4πR².' }),
  choice({ id: 'sphere-formula-02', skill: 'formula', difficulty: 'easy', prompt: 'Công thức thể tích hình cầu bán kính R là gì?', options: ['V = (4/3)πR³', 'V = 4πR²', 'V = πR²', 'V = (2/3)πR²'], answer: 'V = (4/3)πR³', explanation: 'Thể tích hình cầu bằng bốn phần ba tích của π với lập phương bán kính.' }),
  choice({ id: 'sphere-formula-03', skill: 'formula', difficulty: 'medium', prompt: 'Một hình cầu bán kính R nằm khít trong hình trụ bán kính R, cao 2R. Thể tích hình cầu bằng bao nhiêu thể tích hình trụ?', options: ['2/3 thể tích hình trụ', '1/3 thể tích hình trụ', '1/2 thể tích hình trụ', 'Bằng đúng thể tích hình trụ'], answer: '2/3 thể tích hình trụ', explanation: 'Vtrụ = πR² × 2R = 2πR³; Vcầu = (4/3)πR³ nên Vcầu/Vtrụ = 2/3.' }),
  choice({ id: 'sphere-calc-01', skill: 'calculation', difficulty: 'medium', prompt: 'Mặt cầu có R = 3 cm. Diện tích mặt cầu bằng bao nhiêu?', options: ['36π cm²', '12π cm²', '9π cm²', '27π cm²'], answer: '36π cm²', explanation: 'S = 4πR² = 4π × 3² = 36π cm², xấp xỉ 113,04 cm².' }),
  choice({ id: 'sphere-calc-02', skill: 'calculation', difficulty: 'medium', prompt: 'Hình cầu có R = 6 cm. Thể tích bằng bao nhiêu?', options: ['288π cm³', '144π cm³', '216π cm³', '864π cm³'], answer: '288π cm³', explanation: 'V = (4/3)πR³ = (4/3)π × 6³ = (4/3)π × 216 = 288π cm³.' }),
  choice({ id: 'sphere-app-01', skill: 'application', difficulty: 'hard', prompt: 'Một quả bóng có đường kính 10 cm. Diện tích bề mặt của quả bóng bằng bao nhiêu?', options: ['100π cm²', '400π cm²', '50π cm²', '25π cm²'], answer: '100π cm²', explanation: 'Bán kính R = 10 ÷ 2 = 5 cm. Diện tích mặt cầu S = 4π × 5² = 100π cm².' }),
  choice({ id: 'sphere-reason-01', skill: 'reasoning', difficulty: 'hard', prompt: 'Nếu bán kính mặt cầu tăng gấp đôi thì diện tích mặt cầu thay đổi thế nào?', options: ['Tăng gấp bốn', 'Tăng gấp đôi', 'Tăng gấp tám', 'Không đổi'], answer: 'Tăng gấp bốn', explanation: 'S = 4πR². Khi R tăng gấp đôi, R² tăng gấp 2² = 4 lần.' }),
  choice({ id: 'sphere-reason-02', skill: 'reasoning', difficulty: 'hard', prompt: 'Nếu bán kính hình cầu tăng gấp đôi thì thể tích hình cầu thay đổi thế nào?', options: ['Tăng gấp tám', 'Tăng gấp bốn', 'Tăng gấp đôi', 'Tăng gấp sáu'], answer: 'Tăng gấp tám', explanation: 'V = (4/3)πR³. Khi R tăng gấp đôi, R³ tăng gấp 2³ = 8 lần.' }),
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

export function selectSphereAssessment(random: () => number = Math.random): AssessmentQuestion[] {
  const selected = STANDARD_SLOTS.flatMap((slot) => shuffled(
    SPHERE_QUESTION_BANK.filter((question) => question.skill === slot.skill && question.difficulty === slot.difficulty),
    random,
  ).slice(0, slot.count))
  if (selected.length !== 10) throw new Error('Sphere assessment bank does not satisfy the standard blueprint.')
  return shuffled(selected, random).map((question) => ({ ...question, options: shuffled(question.options, random) }))
}
