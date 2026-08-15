import type { GuidedExample } from './lesson'

export const QUADRILATERAL_PRISM_GUIDED_EXAMPLES: readonly GuidedExample[] = [
  {
    id: 'quadrilateral-prism-example-recognition',
    title: 'Nhận diện lăng trụ đáy hình thang',
    description: 'Gọi đúng hai đáy, các cạnh bên và các mặt bên trước khi dùng công thức.',
    difficulty: 'basic',
    prompt: 'Lăng trụ đứng ABCD.A′B′C′D′ có đáy ABCD là hình thang.',
    params: { a: 6, c: 3.5, d: 4, h: 5 },
    givenParams: ['h'],
    learningGoal: 'Nhận ra cấu trúc của lăng trụ đứng tứ giác không phụ thuộc đáy có phải hình chữ nhật hay không.',
    question: 'Chỉ ra hai mặt đáy, bốn cạnh bên và bốn mặt bên.',
    hints: ['Hai đáy có các đỉnh tương ứng A–A′, B–B′, C–C′, D–D′.', 'Cạnh bên nối hai đỉnh tương ứng.'],
    solutionSteps: [
      'Hai mặt đáy là ABCD và A′B′C′D′.',
      'Bốn cạnh bên là AA′, BB′, CC′ và DD′.',
      'Bốn mặt bên là ABB′A′, BCC′B′, CDD′C′ và DAA′D′.',
    ],
    takeaway: 'Hình hộp chữ nhật chỉ là một trường hợp riêng của lăng trụ đứng tứ giác.',
    required: true,
    sourceReference: 'KHỐI 7 / LĂNG TRỤ ĐỨNG TỨ GIÁC · nhận biết cấu trúc',
  },
  {
    id: 'quadrilateral-prism-example-volume',
    title: 'Thể tích lăng trụ đáy hình thang',
    description: 'Tính diện tích hình thang đáy trước, sau đó nhân chiều cao lăng trụ.',
    difficulty: 'intermediate',
    prompt: 'Đáy là hình thang có hai cạnh song song 8 cm và 5 cm, chiều cao hình thang 4 cm. Chiều cao lăng trụ là 6 cm.',
    params: { a: 8, c: 5, d: 4, h: 6 },
    givenParams: ['a', 'c', 'd', 'h'],
    learningGoal: 'Phân biệt chiều cao của tứ giác đáy với chiều cao của lăng trụ.',
    question: 'Tính thể tích lăng trụ.',
    hints: ['Tính Sđáy = (8 + 5) × 4 ÷ 2.', 'Sau đó dùng V = Sđáy × h.'],
    solutionSteps: ['Diện tích đáy: Sđáy = (8 + 5) × 4 ÷ 2 = 26 cm².', 'Thể tích: V = 26 × 6 = 156 cm³.'],
    takeaway: 'Chiều cao hình thang dùng để tính Sđáy; chiều cao lăng trụ dùng để tính V.',
    required: true,
    sourceReference: 'KHỐI 7 / LĂNG TRỤ ĐỨNG TỨ GIÁC · ví dụ thể tích',
  },
  {
    id: 'quadrilateral-prism-example-surface',
    title: 'Bọc một lăng trụ tứ giác',
    description: 'Kết hợp chu vi đáy, chiều cao lăng trụ và diện tích hai đáy.',
    difficulty: 'intermediate',
    prompt: 'Một lăng trụ có chu vi đáy 22 cm, chiều cao 7 cm và diện tích một đáy 18 cm².',
    params: { perimeter: 22, h: 7, baseArea: 18 },
    givenParams: ['Cđáy', 'h', 'Sđáy'],
    learningGoal: 'Phân biệt diện tích xung quanh với diện tích toàn phần.',
    question: 'Tính diện tích xung quanh và diện tích toàn phần.',
    hints: ['Dùng Sxq = Cđáy × h.', 'Dùng Stp = Sxq + 2Sđáy.'],
    solutionSteps: ['Sxq = 22 × 7 = 154 cm².', 'Stp = 154 + 2 × 18 = 190 cm².'],
    takeaway: 'Diện tích toàn phần luôn cộng thêm cả hai mặt đáy.',
    required: true,
    sourceReference: 'KHỐI 7 / LĂNG TRỤ ĐỨNG TỨ GIÁC · diện tích xung quanh và toàn phần',
  },
] as const

export const REQUIRED_QUADRILATERAL_PRISM_EXAMPLE_IDS = QUADRILATERAL_PRISM_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
