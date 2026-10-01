import type { GuidedExample } from './lesson'

export const SQUARE_PYRAMID_GUIDED_EXAMPLES: readonly GuidedExample[] = [
  {
    id: 'square-pyramid-example-a6-h4-d5-area-volume',
    title: 'Diện tích xung quanh và thể tích hình chóp S.ABCD',
    description: 'Tính diện tích xung quanh từ trung đoạn và thể tích từ chiều cao.',
    difficulty: 'basic',
    prompt: 'Tính diện tích xung quanh và thể tích của hình chóp tứ giác đều S.ABCD, biết độ dài cạnh đáy bằng 6 cm, chiều cao bằng 4 cm và trung đoạn bằng 5 cm.',
    question: 'Tính diện tích xung quanh và thể tích của hình chóp tứ giác đều S.ABCD, biết độ dài cạnh đáy bằng 6 cm, chiều cao bằng 4 cm và trung đoạn bằng 5 cm.',
    params: { a: 6, h: 4, d: 5 },
    givenParams: ['a', 'h', 'd'],
    solutionSteps: [
      'Nửa chu vi của đáy ABCD là: (4 · 6) : 2 = 12 (cm).',
      'Diện tích xung quanh của hình chóp tứ giác đều S.ABCD là:\nSxq = p · d = 12 · 5 = 60 (cm²).',
      'Diện tích đáy ABCD là: S = 6² = 36 (cm²).',
      'Thể tích của hình chóp tứ giác đều S.ABCD là:\nV = (1/3)S · h = (1/3) · 36 · 4 = 48 (cm³).',
    ],
    visualAsset: '/question-bank/visual/square_pyramid/square-pyramid-a6-h4-d5.png',
    required: true,
    sourceReference: 'HÌNH CHÓP TỨ GIÁC ĐỀU · Ví dụ 1',
  },
  {
    id: 'square-pyramid-example-a25-h27-volume',
    title: 'Thể tích hình chóp S.ABCD',
    description: 'Tính thể tích từ cạnh đáy và chiều cao.',
    difficulty: 'intermediate',
    prompt: 'Cho hình chóp tứ giác đều S.ABCD biết AD = 25 mm, SO = 27 mm. Tính thể tích hình chóp tứ giác đều S.ABCD?',
    question: 'Cho hình chóp tứ giác đều S.ABCD biết AD = 25 mm, SO = 27 mm. Tính thể tích hình chóp tứ giác đều S.ABCD?',
    params: { a: 25, h: 27 },
    givenParams: ['a', 'h'],
    solutionSteps: [
      'Thể tích hình chóp tứ giác đều S.ABCD là:\nV = (1/3) · S · h = (1/3) · 25² · 27 = 5625 (mm³).',
    ],
    visualAsset: '/question-bank/visual/square_pyramid/square-pyramid-a25-h27.png',
    required: true,
    sourceReference: 'HÌNH CHÓP TỨ GIÁC ĐỀU · Ví dụ 2',
  },
] as const

export const REQUIRED_SQUARE_PYRAMID_EXAMPLE_IDS = SQUARE_PYRAMID_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
