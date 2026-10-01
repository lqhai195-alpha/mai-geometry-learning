import type { GuidedExample, LessonObjectGroup } from './lesson'

export const CONE_RECOGNITION = [
  'Hình nón có một đỉnh S, một đáy là hình tròn tâm O và một mặt xung quanh cong.',
  'SO = h là đường cao, vuông góc với mặt đáy tại O.',
  'OA = R là bán kính đáy; SA và SB là các đường sinh có cùng độ dài l.',
  'Khi trải mặt xung quanh, ta được một hình quạt bán kính l có độ dài cung bằng chu vi đường tròn đáy 2πR.',
] as const

export const CONE_OBJECTS: readonly LessonObjectGroup[] = [
  {
    label: 'Đỉnh và điểm mốc',
    items: [
      'S — đỉnh của hình nón',
      'O — tâm của mặt đáy',
      'A, B — các điểm mốc trên đường tròn đáy',
    ],
  },
  {
    label: 'Đoạn đặc biệt',
    items: [
      'SO — đường cao h, vuông góc với mặt đáy',
      'OA — bán kính đáy R',
      'SA và SB — hai đường sinh có độ dài l',
    ],
  },
  {
    label: 'Mặt',
    items: [
      'base — mặt đáy hình tròn tâm O',
      'lateral — mặt xung quanh cong; khi trải phẳng là một hình quạt',
    ],
  },
] as const

export const CONE_GUIDED_EXAMPLES: readonly GuidedExample[] = [
  {
    id: 'cone-example-r6-l10-area-volume',
    title: 'Diện tích và thể tích hình nón',
    description: 'Tìm chiều cao từ đường sinh và bán kính trước khi tính thể tích.',
    difficulty: 'basic',
    prompt: 'Cho một hình nón có độ dài đường sinh bằng 10 cm, bán kính đáy bằng 6 cm (hình dưới).',
    params: { r: 6, h: 8, l: 10 },
    givenParams: ['r', 'l'],
    question: 'a) Tính diện tích xung quanh của hình nón.\nb) Tính thể tích của hình nón.',
    solutionSteps: [
      'a) Diện tích xung quanh của hình nón là:\nSxq = πrl = π · 6 · 10 = 60π (cm²).',
      'b) Tam giác SOB vuông tại O, áp dụng định lý Pythagore ta có:\nOB² + SO² = SB².\n6² + SO² = 10².\nSO² = 100 − 36 = 64.\nSO = 8 (cm).',
      'Chiều cao của hình nón là h = SO = 8 cm. Thể tích của hình nón là:\nV = (1/3)πr²h = (1/3)π · 6² · 8 = 96π (cm³).',
    ],
    visualAsset: '/question-bank/visual/cone/cone-r6-l10.png',
    required: true,
    sourceReference: 'HÌNH NÓN · Ví dụ 1',
  },
  {
    id: 'cone-example-l13-h12-area-volume',
    title: 'Tính từ đường sinh và chiều cao',
    description: 'Tìm bán kính rồi tính diện tích xung quanh và thể tích.',
    difficulty: 'intermediate',
    prompt: 'Tính diện tích xung quanh và thể tích của một hình nón có độ dài đường sinh bằng 13 cm và chiều cao bằng 12 cm.',
    question: 'Tính diện tích xung quanh và thể tích của một hình nón có độ dài đường sinh bằng 13 cm và chiều cao bằng 12 cm.',
    params: { r: 5, h: 12, l: 13 },
    givenParams: ['l', 'h'],
    solutionSteps: [
      'Tính bán kính đáy (r):\nr = √(l² − h²) = √(13² − 12²) = √(169 − 144) = √25 = 5 (cm).',
      'Tính diện tích xung quanh (Sxq):\nSxq = πrl = π · 5 · 13 = 65π (cm²).',
      'Tính thể tích (V):\nV = (1/3)πr²h = (1/3)π · 5² · 12 = 100π (cm³).',
    ],
    required: true,
    sourceReference: 'HÌNH NÓN · Ví dụ 2',
  },
] as const

export const REQUIRED_CONE_EXAMPLE_IDS = CONE_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
