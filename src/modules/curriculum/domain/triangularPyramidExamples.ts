import type { GuidedExample } from './lesson'

export const TRIANGULAR_PYRAMID_GUIDED_EXAMPLES: readonly GuidedExample[] = [
  {
    id: 'triangular-pyramid-example-5-6-lateral-area',
    title: 'Diện tích xung quanh hình chóp S.ABC',
    description: 'Tính diện tích xung quanh từ nửa chu vi đáy và trung đoạn.',
    difficulty: 'basic',
    prompt: 'Tính diện tích xung quanh của hình chóp tam giác đều S.ABC trong hình dưới:',
    params: { a: 5, d: 6 },
    givenParams: ['a', 'd'],
    question: 'Tính diện tích xung quanh của hình chóp tam giác đều S.ABC trong hình dưới:',
    solutionSteps: [
      'Nửa chu vi đáy của hình chóp tam giác đều là: p = 1/2 (5 + 5 + 5) = 15/2 (cm).',
      'Trung đoạn của hình chóp tam giác đều là d = SH = 6 cm.',
      'Diện tích xung quanh của hình chóp tam giác đều S.ABC là: Sxq = 15/2 · 6 = 45 (cm²).',
    ],
    visualAsset: '/question-bank/visual/triangular_pyramid/lateral-area-5-6.png',
    required: true,
    sourceReference: 'HÌNH CHÓP TAM GIÁC ĐỀU · Ví dụ 1',
  },
  {
    id: 'triangular-pyramid-example-6-10-volume',
    title: 'Thể tích hình chóp S.ABC',
    description: 'Tìm diện tích đáy tam giác đều trước khi tính thể tích.',
    difficulty: 'intermediate',
    prompt: 'Tính thể tích hình chóp tam giác đều S.ABC trong hình dưới, biết cạnh đáy bằng 6 cm, chiều cao của hình chóp SO = 10 cm. Cho biết √27 ≈ 5,2. (Làm tròn kết quả đến hàng phần mười).',
    params: { a: 6, h: 10 },
    givenParams: ['a', 'h'],
    question: 'Tính thể tích hình chóp tam giác đều S.ABC trong hình dưới, biết cạnh đáy bằng 6 cm, chiều cao của hình chóp SO = 10 cm. Cho biết √27 ≈ 5,2. (Làm tròn kết quả đến hàng phần mười).',
    solutionSteps: [
      'Trong tam giác đều ABC có CH ⟂ AB nên CH là trung tuyến của ΔABC.',
      'Suy ra BH = HA = 1/2 AB = 3 (cm).',
      'Tam giác AHC vuông tại H nên HA² + HC² = AC² (định lí Pythagore).',
      'Suy ra 3² + HC² = 6².\nHC² = 36 − 9.\nHC² = 27.\nHC = √27 ≈ 5,2.',
      'Diện tích tam giác ABC là: S = 1/2 AB · CH ≈ 1/2 · 6 · 5,2 = 15,6 (cm²).',
      'Thể tích của hình chóp tam giác đều S.ABC là: V = 1/3 S · h ≈ 1/3 · 15,6 · 10 = 52 (cm³).',
    ],
    visualAsset: '/question-bank/visual/triangular_pyramid/volume-6-10.png',
    required: true,
    sourceReference: 'HÌNH CHÓP TAM GIÁC ĐỀU · Ví dụ 2',
  },
] as const

export const REQUIRED_TRIANGULAR_PYRAMID_EXAMPLE_IDS = TRIANGULAR_PYRAMID_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
