import type { GuidedExample } from './lesson'

export const QUADRILATERAL_PRISM_GUIDED_EXAMPLES: readonly GuidedExample[] = [
  {
    id: 'quadrilateral-prism-example-rhombus-area',
    title: 'Diện tích xung quanh lăng trụ đáy hình thoi',
    description: 'Tính diện tích xung quanh của lăng trụ đứng có đáy hình thoi.',
    difficulty: 'basic',
    prompt: 'Cho hình lăng trụ đứng ABCD.A′B′C′D′ có đáy là hình thoi cạnh 3 cm và chiều cao bằng 5 cm.',
    params: { a: 3, h: 5 },
    givenParams: ['a', 'h'],
    question: 'Tính diện tích xung quanh lăng trụ.',
    solutionSteps: [
      'Chu vi của hình thoi ABCD là: 4 · 3 = 12 (cm).',
      'Diện tích xung quanh lăng trụ là: 12 · 5 = 60 cm².',
    ],
    visualAsset: '/question-bank/visual/quadrilateral_prism/rhombus-prism-abcd-5cm.png',
    required: true,
    sourceReference: 'HÌNH LĂNG TRỤ ĐỨNG TỨ GIÁC · Ví dụ 1',
  },
  {
    id: 'quadrilateral-prism-example-trapezoid-volume',
    title: 'Thể tích lăng trụ đáy hình thang',
    description: 'Tính thể tích lăng trụ đứng tứ giác theo hình vẽ.',
    difficulty: 'intermediate',
    prompt: 'Tính thể tích của hình lăng trụ đứng tứ giác sau.',
    params: { a: 9, c: 4, d: 6, d1: 2.5, h: 15.4 },
    givenParams: ['a', 'c', 'd', 'h'],
    question: 'Tính thể tích của hình lăng trụ đứng tứ giác sau.',
    solutionSteps: [
      'Diện tích đáy của lăng trụ đứng tứ giác là: 1/2 · (4 + 9) · 6 = 39 (cm²).',
      'Thể tích của lăng trụ đứng tứ giác là: 39 · 15,4 = 600,6 (cm³).',
    ],
    visualAsset: '/question-bank/visual/quadrilateral_prism/trapezoid-prism-4-9-6-15_4.png',
    required: true,
    sourceReference: 'HÌNH LĂNG TRỤ ĐỨNG TỨ GIÁC · Ví dụ 2',
  },
] as const

export const REQUIRED_QUADRILATERAL_PRISM_EXAMPLE_IDS = QUADRILATERAL_PRISM_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
