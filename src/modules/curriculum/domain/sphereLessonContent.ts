import type { GuidedExample, LessonObjectGroup } from './lesson'

export const SPHERE_RECOGNITION = [
  'Khi quay nửa đường tròn quanh đường kính AB cố định, ta được một mặt cầu.',
  'Khi quay nửa hình tròn quanh đường kính AB cố định, ta được một hình cầu.',
  'O là tâm; A, B, M thuộc mặt cầu; OA = OB = OM = R và AB = 2R.',
  'Hình cầu không có đỉnh, không có cạnh và được bao quanh bởi một mặt cong liên tục.',
] as const

export const SPHERE_OBJECTS: readonly LessonObjectGroup[] = [
  {
    label: 'Tâm và điểm mốc',
    items: [
      'O — tâm của mặt cầu và hình cầu',
      'A, B — hai đầu mút của đường kính AB',
      'M — một điểm thuộc mặt cầu',
    ],
  },
  {
    label: 'Đoạn đặc biệt',
    items: [
      'OM — một bán kính có độ dài R',
      'AB — đường kính đi qua tâm O, có độ dài 2R',
      'OA và OB — hai bán kính đối nhau, cùng có độ dài R',
    ],
  },
  {
    label: 'Mặt và phần không gian',
    items: [
      'sphere — mặt cầu cong, gồm các điểm cách O một khoảng R',
      'Hình cầu — mặt cầu cùng toàn bộ phần không gian nằm bên trong',
    ],
  },
] as const

export const SPHERE_GUIDED_EXAMPLES: readonly GuidedExample[] = [
  {
    id: 'sphere-example-radius-10-area-volume',
    title: 'Diện tích mặt cầu và thể tích hình cầu',
    description: 'Tính diện tích và thể tích từ bán kính 10 cm.',
    difficulty: 'basic',
    prompt: 'Tính diện tích mặt cầu và thể tích hình cầu có bán kính bằng 10 cm.',
    question: 'Tính diện tích mặt cầu và thể tích hình cầu có bán kính bằng 10 cm.',
    params: { r: 10 },
    givenParams: ['r'],
    solutionSteps: [
      'Diện tích mặt cầu là: S = 4πR² = 4π · 10² = 400π (cm²).',
      'Thể tích hình cầu là: V = 4/3πR³ = 4/3π · 10³ = 4000π/3 (cm³).',
    ],
    required: true,
    sourceReference: 'HÌNH CẦU · Ví dụ 1',
  },
  {
    id: 'sphere-example-football-22-volume',
    title: 'Thể tích quả bóng đá',
    description: 'Tính thể tích quả bóng từ đường kính khoảng 22 cm.',
    difficulty: 'intermediate',
    prompt: 'Quả bóng đá theo tiêu chuẩn FIFA (Liên đoàn bóng đá thế giới) có dạng hình cầu với đường kính khoảng 22 cm (hình dưới). Khi bơm căng quả bóng thì thể tích quả bóng bằng bao nhiêu?',
    question: 'Quả bóng đá theo tiêu chuẩn FIFA (Liên đoàn bóng đá thế giới) có dạng hình cầu với đường kính khoảng 22 cm (hình dưới). Khi bơm căng quả bóng thì thể tích quả bóng bằng bao nhiêu?',
    params: { r: 11 },
    givenParams: ['r'],
    solutionSteps: [
      'Bán kính quả bóng đá: R = 22/2 = 11 (cm).',
      'Thể tích của quả bóng đá: V = 4/3πR³ = 4/3π · 11³ = 5324π/3 ≈ 5575,28 (cm³).',
      'Nếu làm tròn đến hàng đơn vị, thể tích quả bóng khoảng 5575 cm³.',
    ],
    visualAsset: '/question-bank/visual/sphere/football-example-fifa-22cm.png',
    required: true,
    sourceReference: 'HÌNH CẦU · Ví dụ 2',
  },
] as const

export const REQUIRED_SPHERE_EXAMPLE_IDS = SPHERE_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
