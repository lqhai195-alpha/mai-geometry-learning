import type { AssessmentQuestion, AssessmentSkill, QuestionDifficulty } from './question'

type SquarePyramidQuestion = AssessmentQuestion & {
  type: 'choice'
  options: string[]
  explanation: string
  difficulty: QuestionDifficulty
  skill: AssessmentSkill
}

function choice(input: Omit<SquarePyramidQuestion, 'type' | 'topic' | 'hint'> & { topic?: SquarePyramidQuestion['topic'] }): SquarePyramidQuestion {
  return {
    ...input,
    type: 'choice',
    topic: input.topic ?? (input.skill === 'recognition' ? 'recognition' : input.skill === 'structure' ? 'objects' : input.skill === 'formula' ? 'formulas' : 'custom'),
    hint: 'Đối chiếu mô hình, vai trò của O, SO, SH và công thức trước khi chọn.',
  }
}

export const SQUARE_PYRAMID_QUESTION_BANK: readonly SquarePyramidQuestion[] = [
  choice({ id: 'square-pyramid-rec-01', skill: 'recognition', difficulty: 'easy', prompt: 'Mặt đáy của hình chóp tứ giác đều S.ABCD là mặt nào?', options: ['ABCD', 'SAB', 'SBC', 'SCD'], answer: 'ABCD', explanation: 'ABCD là hình vuông làm mặt đáy; bốn mặt chứa S là các mặt bên.' }),
  choice({ id: 'square-pyramid-rec-02', skill: 'recognition', difficulty: 'easy', prompt: 'Điểm O của hình chóp tứ giác đều nằm ở đâu?', options: ['Giao điểm hai đường chéo AC và BD', 'Trung điểm cạnh SA', 'Một đỉnh của đáy', 'Trung điểm cạnh AB'], answer: 'Giao điểm hai đường chéo AC và BD', explanation: 'O là giao điểm hai đường chéo của hình vuông đáy, cách đều A, B, C, D và là chân đường cao SO.' }),
  choice({ id: 'square-pyramid-struct-01', skill: 'structure', difficulty: 'easy', prompt: 'Hình chóp tứ giác đều có bao nhiêu đỉnh?', options: ['4 đỉnh', '5 đỉnh', '6 đỉnh', '8 đỉnh'], answer: '5 đỉnh', explanation: 'Có bốn đỉnh đáy A, B, C, D và một đỉnh chóp S.' }),
  choice({ id: 'square-pyramid-struct-02', skill: 'structure', difficulty: 'medium', prompt: 'Danh sách nào gồm đúng các cạnh của hình chóp S.ABCD?', options: ['AB, BC, CD, DA, SA, SB, SC, SD', 'AB, BC, CD, DA, SO, SH', 'AC, BD, SO, SH, SA, SB, SC, SD', 'AB, BC, CD, DA, AC, BD, SO, SH'], answer: 'AB, BC, CD, DA, SA, SB, SC, SD', explanation: 'Khối có 8 cạnh: 4 cạnh đáy và 4 cạnh bên. SO, SH là các đoạn đặc biệt; AC, BD là đường chéo đáy, không phải cạnh của khối.' }),
  choice({ id: 'square-pyramid-struct-03', skill: 'structure', difficulty: 'medium', prompt: 'Khẳng định nào phân biệt đúng SO và SH?', options: ['SO là đường cao của khối, SH là trung đoạn của mặt bên', 'SO và SH đều là cạnh bên', 'SO là trung đoạn, SH là đường cao của khối', 'SO và SH đều là đường chéo đáy'], answer: 'SO là đường cao của khối, SH là trung đoạn của mặt bên', explanation: 'SO vuông góc với mặt đáy tại O; SH nằm trên mặt bên SCD và vuông góc CD tại trung điểm H.' }),
  choice({ id: 'square-pyramid-formula-01', skill: 'formula', difficulty: 'easy', prompt: 'Công thức diện tích xung quanh của hình chóp tứ giác đều là gì?', options: ['Sxq = p.d', 'Sxq = Sđáy.h', 'Sxq = 2p.h', 'Sxq = p + d'], answer: 'Sxq = p.d', explanation: 'Diện tích xung quanh bằng nửa chu vi đáy p nhân trung đoạn d.' }),
  choice({ id: 'square-pyramid-formula-02', skill: 'formula', difficulty: 'easy', prompt: 'Công thức thể tích hình chóp tứ giác đều là gì?', options: ['V = (1/3)Sđáy.h', 'V = Sđáy.h', 'V = p.d', 'V = 3Sđáy.h'], answer: 'V = (1/3)Sđáy.h', explanation: 'Thể tích hình chóp bằng một phần ba diện tích đáy nhân chiều cao.' }),
  choice({ id: 'square-pyramid-formula-03', skill: 'formula', difficulty: 'medium', prompt: 'Trong công thức Sxq = p.d, đại lượng d là đoạn nào trên hình?', options: ['Trung đoạn SH', 'Đường cao SO', 'Cạnh bên SC', 'Đường chéo AC'], answer: 'Trung đoạn SH', explanation: 'd là chiều cao của một mặt bên, tức trung đoạn SH; không phải chiều cao SO của khối.' }),
  choice({ id: 'square-pyramid-calc-01', skill: 'calculation', difficulty: 'medium', prompt: 'Cạnh đáy bằng 5 cm và trung đoạn d = 6 cm. Sxq bằng bao nhiêu?', options: ['30 cm²', '45 cm²', '60 cm²', '120 cm²'], answer: '60 cm²', explanation: 'p = (4 × 5) ÷ 2 = 10 cm; Sxq = 10 × 6 = 60 cm².' }),
  choice({ id: 'square-pyramid-calc-02', skill: 'calculation', difficulty: 'medium', prompt: 'Đáy vuông cạnh 6 cm và chiều cao h = 5 cm. Thể tích hình chóp bằng bao nhiêu?', options: ['36 cm³', '60 cm³', '90 cm³', '180 cm³'], answer: '60 cm³', explanation: 'Sđáy = 6 × 6 = 36 cm²; V = (1/3) × 36 × 5 = 60 cm³.' }),
  choice({ id: 'square-pyramid-app-01', skill: 'application', difficulty: 'hard', prompt: 'Một lăng trụ và hình chóp có cùng đáy, cùng chiều cao. Nếu lăng trụ có thể tích 180 cm³ thì hình chóp có thể tích bao nhiêu?', options: ['60 cm³', '90 cm³', '180 cm³', '540 cm³'], answer: '60 cm³', explanation: 'Thể tích hình chóp bằng một phần ba thể tích lăng trụ tương ứng: 180 ÷ 3 = 60 cm³.' }),
  choice({ id: 'square-pyramid-reason-01', skill: 'reasoning', difficulty: 'hard', prompt: 'Nếu giữ nguyên đáy vuông và tăng chiều cao SO gấp đôi, thể tích hình chóp thay đổi thế nào?', options: ['Không đổi', 'Tăng gấp đôi', 'Tăng gấp ba', 'Tăng gấp bốn'], answer: 'Tăng gấp đôi', explanation: 'V = (1/3)Sđáy.h nên khi Sđáy không đổi, thể tích tỉ lệ thuận với h.' }),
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

export function selectSquarePyramidAssessment(random: () => number = Math.random): AssessmentQuestion[] {
  const selected = STANDARD_SLOTS.flatMap((slot) => shuffled(
    SQUARE_PYRAMID_QUESTION_BANK.filter((question) => question.skill === slot.skill && question.difficulty === slot.difficulty),
    random,
  ).slice(0, slot.count))
  if (selected.length !== 10) throw new Error('Square pyramid assessment bank does not satisfy the standard blueprint.')
  return shuffled(selected, random).map((question) => ({ ...question, options: shuffled(question.options, random) }))
}
