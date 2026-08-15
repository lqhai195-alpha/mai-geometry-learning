import type { AssessmentQuestion, AssessmentSkill, QuestionDifficulty } from './question'

type CubeQuestion = AssessmentQuestion & {
  type: 'choice'
  options: string[]
  explanation: string
  difficulty: QuestionDifficulty
  skill: AssessmentSkill
}

function choice(input: Omit<CubeQuestion, 'type' | 'topic' | 'hint'> & { topic?: CubeQuestion['topic'] }): CubeQuestion {
  return {
    ...input,
    type: 'choice',
    topic: input.topic ?? (input.skill === 'recognition' ? 'recognition' : input.skill === 'structure' ? 'objects' : 'formulas'),
    hint: 'Đối chiếu mô hình, công thức và đơn vị trước khi chọn.',
  }
}

export const CUBE_QUESTION_BANK: readonly CubeQuestion[] = [
  choice({ id: 'cube-rec-01', skill: 'recognition', difficulty: 'easy', prompt: 'Hình lập phương có bao nhiêu mặt?', options: ['4 mặt', '5 mặt', '6 mặt', '8 mặt'], answer: '6 mặt', explanation: 'Hình lập phương có sáu mặt bằng nhau.' }),
  choice({ id: 'cube-rec-02', skill: 'recognition', difficulty: 'easy', prompt: 'Mỗi mặt của hình lập phương là hình gì?', options: ['Tam giác đều', 'Hình vuông', 'Hình chữ nhật bất kỳ', 'Hình tròn'], answer: 'Hình vuông', explanation: 'Sáu mặt đều là các hình vuông bằng nhau.' }),
  choice({ id: 'cube-rec-03', skill: 'recognition', difficulty: 'easy', prompt: 'Vật thể nào thường có dạng hình lập phương?', options: ['Lon nước', 'Quả bóng', 'Khối Rubik', 'Hộp giày dài'], answer: 'Khối Rubik', explanation: 'Khối Rubik tiêu chuẩn có sáu mặt vuông và ba kích thước bằng nhau.' }),
  choice({ id: 'cube-rec-04', skill: 'recognition', difficulty: 'easy', prompt: 'Khẳng định nào đúng về hình lập phương?', options: ['Chỉ bốn cạnh bằng nhau', 'Tất cả mười hai cạnh bằng nhau', 'Có hai mặt tròn', 'Không có đỉnh'], answer: 'Tất cả mười hai cạnh bằng nhau', explanation: 'Mọi cạnh của hình lập phương đều có cùng độ dài.' }),
  choice({ id: 'cube-rec-05', skill: 'recognition', difficulty: 'easy', prompt: 'Hình nào chắc chắn không phải hình lập phương?', options: ['Xúc xắc', 'Khối lập phương đơn vị', 'Lon hình trụ', 'Khối Rubik'], answer: 'Lon hình trụ', explanation: 'Hình trụ có hai đáy tròn và một mặt cong.' }),
  choice({ id: 'cube-struct-01', skill: 'structure', difficulty: 'easy', prompt: 'Hình lập phương có bao nhiêu đỉnh?', options: ['4 đỉnh', '6 đỉnh', '8 đỉnh', '12 đỉnh'], answer: '8 đỉnh', explanation: 'Hình lập phương có tám đỉnh.' }),
  choice({ id: 'cube-struct-02', skill: 'structure', difficulty: 'easy', prompt: 'Hình lập phương có bao nhiêu cạnh?', options: ['8 cạnh', '10 cạnh', '12 cạnh', '16 cạnh'], answer: '12 cạnh', explanation: 'Hình lập phương có mười hai cạnh.' }),
  choice({ id: 'cube-struct-03', skill: 'structure', difficulty: 'easy', prompt: 'Tại mỗi đỉnh có bao nhiêu cạnh gặp nhau?', options: ['2 cạnh', '3 cạnh', '4 cạnh', '6 cạnh'], answer: '3 cạnh', explanation: 'Mỗi đỉnh là điểm chung của đúng ba cạnh.' }),
  choice({ id: 'cube-struct-04', skill: 'structure', difficulty: 'medium', prompt: 'Trong hình ABCD.A′B′C′D′, đoạn nào là một cạnh bên?', options: ['AB', 'AC', 'AA′', 'A′C'], answer: 'AA′', explanation: 'AA′ nối hai đỉnh tương ứng của hai mặt đối diện.' }),
  choice({ id: 'cube-struct-05', skill: 'structure', difficulty: 'medium', prompt: 'Mặt nào đối diện với mặt ABCD?', options: ['ABB′A′', 'BCC′B′', 'A′B′C′D′', 'DAA′D′'], answer: 'A′B′C′D′', explanation: 'Hai mặt này không có cạnh chung.' }),
  choice({ id: 'cube-struct-06', skill: 'structure', difficulty: 'medium', prompt: 'Hai mặt đối diện có quan hệ nào?', options: ['Cắt nhau', 'Song song và bằng nhau', 'Vuông góc và khác nhau', 'Chỉ chung một đỉnh'], answer: 'Song song và bằng nhau', explanation: 'Hai mặt đối diện là hai hình vuông bằng nhau trên hai mặt phẳng song song.' }),
  choice({ id: 'cube-formula-01', skill: 'formula', difficulty: 'easy', prompt: 'Công thức diện tích xung quanh của hình lập phương cạnh a là gì?', options: ['a²', '4a²', '6a²', 'a³'], answer: '4a²', explanation: 'Diện tích xung quanh gồm bốn mặt vuông, mỗi mặt a².' }),
  choice({ id: 'cube-formula-02', skill: 'formula', difficulty: 'easy', prompt: 'Công thức thể tích hình lập phương cạnh a là gì?', options: ['3a', '4a²', '6a²', 'a³'], answer: 'a³', explanation: 'V = a × a × a = a³.' }),
  choice({ id: 'cube-formula-03', skill: 'formula', difficulty: 'easy', prompt: 'Diện tích một mặt của hình lập phương cạnh a bằng bao nhiêu?', options: ['a', '2a', 'a²', 'a³'], answer: 'a²', explanation: 'Mỗi mặt là hình vuông cạnh a.' }),
  choice({ id: 'cube-formula-04', skill: 'formula', difficulty: 'medium', prompt: 'Vì sao diện tích xung quanh là 4a²?', options: ['Có bốn mặt bên, mỗi mặt a²', 'Có bốn đỉnh', 'Có sáu mặt tròn', 'Có a lớp khối'], answer: 'Có bốn mặt bên, mỗi mặt a²', explanation: 'Diện tích xung quanh chỉ cộng bốn mặt bên.' }),
  choice({ id: 'cube-formula-05', skill: 'formula', difficulty: 'medium', prompt: 'Biểu thức nào tính tổng diện tích cả sáu mặt?', options: ['4a²', '6a²', 'a³', '12a'], answer: '6a²', explanation: 'Sáu mặt, mỗi mặt có diện tích a².' }),
  choice({ id: 'cube-formula-06', skill: 'formula', difficulty: 'medium', prompt: 'Đơn vị phù hợp của thể tích là gì?', options: ['cm', 'cm²', 'cm³', 'Không có đơn vị'], answer: 'cm³', explanation: 'Thể tích dùng đơn vị khối như cm³.' }),
  choice({ id: 'cube-calc-01', skill: 'calculation', difficulty: 'medium', prompt: 'Hình lập phương cạnh 5 cm có diện tích xung quanh bằng bao nhiêu?', options: ['20 cm²', '25 cm²', '100 cm²', '125 cm²'], answer: '100 cm²', explanation: 'Sxq = 4 × 5² = 100 cm².' }),
  choice({ id: 'cube-calc-02', skill: 'calculation', difficulty: 'medium', prompt: 'Hình lập phương cạnh 3 cm có thể tích bằng bao nhiêu?', options: ['9 cm³', '18 cm³', '27 cm³', '36 cm³'], answer: '27 cm³', explanation: 'V = 3³ = 27 cm³.' }),
  choice({ id: 'cube-calc-03', skill: 'calculation', difficulty: 'medium', prompt: 'Hình lập phương cạnh 4 cm có tổng diện tích sáu mặt bằng bao nhiêu?', options: ['64 cm²', '80 cm²', '96 cm²', '128 cm²'], answer: '96 cm²', explanation: 'Stp = 6 × 4² = 96 cm².' }),
  choice({ id: 'cube-calc-04', skill: 'calculation', difficulty: 'medium', prompt: 'Hình lập phương có thể tích 64 cm³ thì cạnh dài bao nhiêu?', options: ['4 cm', '8 cm', '16 cm', '32 cm'], answer: '4 cm', explanation: 'a³ = 64 nên a = 4 cm.' }),
  choice({ id: 'cube-app-01', skill: 'application', difficulty: 'hard', topic: 'custom', prompt: 'Một hộp lập phương cạnh 20 cm. Thể tích chứa tối đa là bao nhiêu?', options: ['400 cm³', '1 200 cm³', '8 000 cm³', '24 000 cm³'], answer: '8 000 cm³', explanation: 'V = 20³ = 8 000 cm³.' }),
  choice({ id: 'cube-app-02', skill: 'application', difficulty: 'hard', topic: 'custom', prompt: 'Một khối lập phương cạnh 10 cm được sơn bốn mặt bên. Diện tích cần sơn là bao nhiêu?', options: ['100 cm²', '400 cm²', '600 cm²', '1 000 cm²'], answer: '400 cm²', explanation: 'Sxq = 4 × 10² = 400 cm².' }),
  choice({ id: 'cube-app-03', skill: 'application', difficulty: 'hard', topic: 'custom', prompt: 'Một bể nhỏ dạng lập phương cạnh 30 cm chứa đầy nước. Thể tích nước là bao nhiêu?', options: ['900 cm³', '2 700 cm³', '9 000 cm³', '27 000 cm³'], answer: '27 000 cm³', explanation: 'V = 30³ = 27 000 cm³.' }),
  choice({ id: 'cube-app-04', skill: 'application', difficulty: 'hard', topic: 'custom', prompt: 'Cần bao nhiêu khối cạnh 1 cm để xếp kín khối lập phương cạnh 4 cm?', options: ['16 khối', '32 khối', '64 khối', '96 khối'], answer: '64 khối', explanation: '4 × 4 × 4 = 64 khối.' }),
  choice({ id: 'cube-reason-01', skill: 'reasoning', difficulty: 'hard', topic: 'custom', prompt: 'Nếu cạnh tăng gấp đôi thì thể tích tăng bao nhiêu lần?', options: ['2 lần', '4 lần', '6 lần', '8 lần'], answer: '8 lần', explanation: '(2a)³ = 8a³.' }),
  choice({ id: 'cube-reason-02', skill: 'reasoning', difficulty: 'hard', topic: 'custom', prompt: 'Nếu cạnh tăng gấp đôi thì diện tích xung quanh tăng bao nhiêu lần?', options: ['2 lần', '4 lần', '6 lần', '8 lần'], answer: '4 lần', explanation: '4(2a)² gấp bốn lần 4a².' }),
  choice({ id: 'cube-reason-03', skill: 'reasoning', difficulty: 'hard', topic: 'custom', prompt: 'Minh tính thể tích khối cạnh 3 cm bằng 3 × 3 = 9 cm². Minh sai ở đâu?', options: ['Thiếu nhân thêm chiều cao 3 cm', 'Dùng quá nhiều thừa số', 'Đơn vị cm² là đúng', 'Không cần tính'], answer: 'Thiếu nhân thêm chiều cao 3 cm', explanation: 'Thể tích cần ba kích thước: 3 × 3 × 3 = 27 cm³.' }),
  choice({ id: 'cube-reason-04', skill: 'reasoning', difficulty: 'hard', topic: 'custom', prompt: 'Hai khối có cạnh 2 cm và 4 cm. Thể tích khối lớn gấp mấy lần?', options: ['2 lần', '4 lần', '6 lần', '8 lần'], answer: '8 lần', explanation: '4³ : 2³ = 64 : 8 = 8.' }),
  choice({ id: 'cube-reason-05', skill: 'reasoning', difficulty: 'hard', topic: 'custom', prompt: 'Khẳng định nào sai?', options: ['Có 8 đỉnh', 'Có 12 cạnh bằng nhau', 'Thể tích có đơn vị vuông', 'Mỗi mặt là hình vuông'], answer: 'Thể tích có đơn vị vuông', explanation: 'Thể tích dùng đơn vị khối.' }),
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

export function selectCubeAssessment(random: () => number = Math.random): AssessmentQuestion[] {
  const selected = STANDARD_SLOTS.flatMap((slot) => shuffled(
    CUBE_QUESTION_BANK.filter((question) => question.skill === slot.skill && question.difficulty === slot.difficulty),
    random,
  ).slice(0, slot.count))

  if (selected.length !== 10) throw new Error('Cube assessment bank does not satisfy the standard blueprint.')
  return shuffled(selected, random).map((question) => ({
    ...question,
    options: shuffled(question.options, random),
  }))
}
