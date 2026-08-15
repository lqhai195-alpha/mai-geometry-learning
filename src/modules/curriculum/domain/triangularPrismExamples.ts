import type { GuidedExample } from './lesson'

export const TRIANGULAR_PRISM_GUIDED_EXAMPLES: readonly GuidedExample[] = [
  {
    id: 'triangular-prism-example-roof',
    title: 'Mái che dạng lăng trụ tam giác',
    description: 'Tách diện tích đáy tam giác rồi nhân với chiều cao lăng trụ.',
    difficulty: 'basic',
    prompt: 'Một khối mái che có đáy là tam giác vuông diện tích 12 m² và chiều cao lăng trụ 5 m.',
    params: { baseArea: 12, h: 5 },
    givenParams: ['Sđáy', 'h'],
    learningGoal: 'Hiểu thể tích lăng trụ đứng phụ thuộc vào diện tích một đáy và chiều cao.',
    question: 'Tính thể tích khối mái che.',
    hints: ['Dùng V = Sđáy × h.', 'Thay Sđáy = 12 và h = 5.'],
    solutionSteps: ['Thể tích: V = Sđáy × h.', 'V = 12 × 5 = 60 m³.'],
    takeaway: 'Với mọi lăng trụ đứng, thể tích bằng diện tích đáy nhân chiều cao lăng trụ.',
    required: true,
    sourceReference: 'KHỐI 7 / LĂNG TRỤ ĐỨNG TAM GIÁC · ví dụ thể tích',
  },
  {
    id: 'triangular-prism-example-lateral-area',
    title: 'Sơn các mặt bên',
    description: 'Dùng chu vi tam giác đáy để tính diện tích xung quanh.',
    difficulty: 'intermediate',
    prompt: 'Một lăng trụ đứng có chu vi đáy 18 cm và chiều cao lăng trụ 10 cm. Chỉ sơn các mặt bên.',
    params: { perimeter: 18, h: 10 },
    givenParams: ['Cđáy', 'h'],
    learningGoal: 'Với lăng trụ tam giác, có ba mặt bên và tổng diện tích của chúng là Cđáy × h.',
    question: 'Tính diện tích cần sơn.',
    hints: ['Diện tích xung quanh = chu vi đáy × chiều cao.', 'Dùng Sxq = Cđáy × h.'],
    solutionSteps: ['Sxq = Cđáy × h.', 'Sxq = 18 × 10 = 180 cm².'],
    takeaway: 'Không cần cộng hai mặt tam giác khi đề chỉ hỏi diện tích xung quanh.',
    required: true,
    sourceReference: 'KHỐI 7 / LĂNG TRỤ ĐỨNG TAM GIÁC · diện tích xung quanh',
  },
  {
    id: 'triangular-prism-example-total-area',
    title: 'Làm hộp quà hình lăng trụ',
    description: 'Kết hợp diện tích xung quanh với hai mặt đáy tam giác.',
    difficulty: 'intermediate',
    prompt: 'Một hộp quà có diện tích xung quanh 96 cm² và diện tích một đáy tam giác 15 cm².',
    params: { lateralArea: 96, baseArea: 15 },
    givenParams: ['Sxq', 'Sđáy'],
    learningGoal: 'Phân biệt diện tích toàn phần với diện tích xung quanh.',
    question: 'Tính diện tích toàn phần của hộp quà.',
    hints: ['Có hai đáy tam giác bằng nhau.', 'Dùng Stp = Sxq + 2Sđáy.'],
    solutionSteps: ['Stp = Sxq + 2Sđáy.', 'Stp = 96 + 2 × 15 = 126 cm².'],
    takeaway: 'Diện tích toàn phần gồm các mặt bên và cả hai mặt đáy.',
    required: true,
    sourceReference: 'KHỐI 7 / LĂNG TRỤ ĐỨNG TAM GIÁC · diện tích toàn phần',
  },
] as const

export const REQUIRED_TRIANGULAR_PRISM_EXAMPLE_IDS = TRIANGULAR_PRISM_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
