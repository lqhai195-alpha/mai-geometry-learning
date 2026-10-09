import type { GuidedExample } from './lesson'

export const TRIANGULAR_PRISM_GUIDED_EXAMPLES: readonly GuidedExample[] = [
  {
    id: 'triangular-prism-example-calendar',
    title: 'Giá đỡ của quyển lịch để bàn',
    description: 'Tính diện tích bìa dùng làm giá đỡ dạng lăng trụ đứng tam giác.',
    difficulty: 'intermediate',
    prompt: 'Một quyển lịch để bàn (H.10.25) gồm các tờ lịch được đặt trên một giá đỡ bằng bìa có dạng hình lăng trụ đứng tam giác. Tính diện tích bìa dùng để làm giá đỡ của quyển lịch.',
    params: { a: 7, b: 20, c: 20, h: 25, perimeter: 47 },
    givenParams: ['a', 'b', 'c', 'h'],
    learningGoal: 'Vận dụng công thức diện tích xung quanh của lăng trụ đứng tam giác.',
    question: 'Tính diện tích bìa dùng để làm giá đỡ của quyển lịch.',
    solutionSteps: [
      'Diện tích bìa dùng để làm giá đỡ của quyển lịch là diện tích xung quanh của hình lăng trụ đứng tam giác:',
      'Sxq = C · h = (20 + 20 + 7) · 25 = 47 · 25 = 1 175 (cm²).',
    ],
    visualAsset: '/question-bank/visual/triangular_prism/desk-calendar-25-20-7.png',
    required: true,
    sourceReference: 'HÌNH LĂNG TRỤ ĐỨNG TAM GIÁC · Ví dụ 1',
  },
  {
    id: 'triangular-prism-example-wheel-chock',
    title: 'Khối gỗ chèn bánh xe',
    description: 'Tính thể tích khối gỗ dạng lăng trụ đứng tam giác.',
    difficulty: 'intermediate',
    prompt: 'Ông Khôi làm một khối gỗ hình lăng trụ đứng tam giác, kích thước như Hình 10.38, để chèn bánh xe. Tính thể tích của khối gỗ.',
    params: { a: 60, b: 90, baseArea: 0.5 * 60 * 90, h: 70 },
    givenParams: ['a', 'b', 'h'],
    learningGoal: 'Vận dụng công thức thể tích bằng diện tích đáy nhân chiều cao lăng trụ.',
    question: 'Tính thể tích của khối gỗ.',
    solutionSteps: [
      'Thể tích của khối gỗ là:',
      'V = Sđáy · h = 1/2 · 60 · 90 · 70 = 189 000 (cm³) = 0,189 (m³).',
    ],
    visualAsset: '/question-bank/visual/triangular_prism/wood-wheel-chock-60-70-90.png',
    required: true,
    sourceReference: 'HÌNH LĂNG TRỤ ĐỨNG TAM GIÁC · Ví dụ 2',
  },
] as const

export const REQUIRED_TRIANGULAR_PRISM_EXAMPLE_IDS = TRIANGULAR_PRISM_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
