import type { GuidedExample } from './lesson'

export const RECTANGULAR_PRISM_GUIDED_EXAMPLES: readonly GuidedExample[] = [
  {
    id: 'rectangular-prism-example-box-volume',
    title: 'Hộp sữa hình hộp chữ nhật',
    description: 'Dùng ba kích thước để tính thể tích một vật quen thuộc.',
    difficulty: 'basic',
    prompt: 'Một hộp sữa có chiều dài 6 cm, chiều rộng 4 cm và chiều cao 12 cm.',
    params: { a: 6, b: 4, h: 12 },
    givenParams: ['a', 'b', 'h'],
    learningGoal: 'Nhận ra thể tích là số khối đơn vị xếp vừa trong hộp.',
    question: 'Tính thể tích hộp sữa.',
    hints: ['Dùng V = abh.', 'Thay a = 6, b = 4, h = 12 rồi nhân ba số.'],
    solutionSteps: ['Thể tích: V = a × b × h.', 'V = 6 × 4 × 12 = 288 cm³.'],
    takeaway: 'Thể tích hình hộp chữ nhật dùng đủ cả chiều dài, chiều rộng và chiều cao.',
    required: true,
    sourceReference: 'KHỐI 7 / HÌNH HỘP CHỮ NHẬT · ví dụ vận dụng thể tích',
  },
  {
    id: 'rectangular-prism-example-lateral-area',
    title: 'Dán giấy bốn mặt bên',
    description: 'Tách chu vi đáy khỏi hai mặt đáy để chọn đúng diện tích xung quanh.',
    difficulty: 'intermediate',
    prompt: 'Một hộp quà dài 10 cm, rộng 6 cm, cao 8 cm được dán giấy ở bốn mặt bên.',
    params: { a: 10, b: 6, h: 8 },
    givenParams: ['a', 'b', 'h'],
    learningGoal: 'Biết diện tích xung quanh chỉ gồm bốn mặt bên.',
    question: 'Tính diện tích giấy cần dùng, không tính hai đáy.',
    hints: ['Chu vi đáy là 2(a + b).', 'Dùng Sxq = 2(a + b)h.'],
    solutionSteps: ['Chu vi đáy: 2(10 + 6) = 32 cm.', 'Diện tích xung quanh: Sxq = 32 × 8 = 256 cm².'],
    takeaway: 'Nếu đề chỉ nói dán hoặc sơn bốn mặt bên, không cộng diện tích hai đáy.',
    required: true,
    sourceReference: 'KHỐI 7 / HÌNH HỘP CHỮ NHẬT · diện tích xung quanh',
  },
  {
    id: 'rectangular-prism-example-surface-area',
    title: 'Bọc kín một thùng carton',
    description: 'Kết hợp ba cặp mặt đối diện để tính diện tích toàn phần.',
    difficulty: 'intermediate',
    prompt: 'Một thùng carton dài 8 cm, rộng 5 cm, cao 3 cm được bọc kín cả sáu mặt.',
    params: { a: 8, b: 5, h: 3 },
    givenParams: ['a', 'b', 'h'],
    learningGoal: 'Phân biệt diện tích toàn phần với diện tích xung quanh.',
    question: 'Tính diện tích bìa cần để bọc kín thùng.',
    hints: ['Dùng Stp = 2(ab + bh + ah).', 'Tính ba tích ab, bh và ah trước khi cộng.'],
    solutionSteps: ['Stp = 2(8 × 5 + 5 × 3 + 8 × 3).', 'Stp = 2(40 + 15 + 24) = 158 cm².'],
    takeaway: 'Bọc kín cả sáu mặt thì dùng diện tích toàn phần.',
    required: true,
    sourceReference: 'KHỐI 7 / HÌNH HỘP CHỮ NHẬT · diện tích toàn phần',
  },
] as const

export const REQUIRED_RECTANGULAR_PRISM_EXAMPLE_IDS = RECTANGULAR_PRISM_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
