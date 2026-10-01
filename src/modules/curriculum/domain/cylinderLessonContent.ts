import type { GuidedExample, LessonObjectGroup } from './lesson'

export const CYLINDER_RECOGNITION = [
  'Hình trụ có hai đáy là hai hình tròn bằng nhau nằm trên hai mặt phẳng song song.',
  'Hình trụ không có đỉnh và không có cạnh của đa diện; mặt xung quanh là một mặt cong.',
  'Các đường sinh như AB, CD song song, bằng nhau và có độ dài bằng chiều cao h.',
  'O và O′ là tâm hai đáy; R là bán kính đáy; OO′ là chiều cao.',
] as const

export const CYLINDER_OBJECTS: readonly LessonObjectGroup[] = [
  {
    label: 'Tâm và điểm mốc',
    items: [
      'O — tâm mặt đáy dưới',
      'O1 — tâm mặt đáy trên, đọc là O phẩy',
      'A, B, C, D — các điểm mốc trên hai đường tròn đáy',
    ],
  },
  {
    label: 'Đoạn đặc biệt',
    items: [
      'OO1 — chiều cao h của hình trụ',
      'O1A và OC — hai bán kính đáy có độ dài R',
      'AB và CD — hai đường sinh có độ dài bằng h',
    ],
  },
  {
    label: 'Mặt',
    items: [
      'bottom — mặt đáy dưới hình tròn',
      'top — mặt đáy trên hình tròn',
      'lateral — mặt xung quanh cong',
    ],
  },
] as const

export const CYLINDER_GUIDED_EXAMPLES: readonly GuidedExample[] = [
  {
    id: 'cylinder-example-r4-h6-lateral-area',
    title: 'Diện tích xung quanh hình trụ',
    description: 'Tính diện tích xung quanh từ bán kính đáy và chiều cao.',
    difficulty: 'basic',
    prompt: 'Tính diện tích xung quanh của một hình trụ có bán kính đáy là 4 cm và chiều cao là 6 cm.',
    question: 'Tính diện tích xung quanh của một hình trụ có bán kính đáy là 4 cm và chiều cao là 6 cm.',
    params: { r: 4, h: 6 },
    givenParams: ['r', 'h'],
    solutionSteps: ['Sxq = 2πrh = 2 · π · 4 · 6 = 48π (cm²).'],
    visualAsset: '/question-bank/visual/cylinder/cylinder-lateral-area-r4-h6.png',
    required: true,
    sourceReference: 'HÌNH TRỤ · Ví dụ 1',
  },
  {
    id: 'cylinder-example-water-tank-area-volume',
    title: 'Diện tích và sức chứa thùng nước',
    description: 'Tính diện tích xung quanh và đổi thể tích ra lít.',
    difficulty: 'intermediate',
    prompt: 'Một thùng nước có dạng hình trụ với chiều cao bằng 1,6 m và bán kính đáy bằng 0,5 m.',
    question: 'a) Tính diện tích xung quanh của thùng nước.\nb) Hỏi thùng chứa được bao nhiêu lít nước?\n(Coi chiều dày của thùng không đáng kể và làm tròn kết quả ở câu b đến hàng đơn vị của lít).',
    params: { r: 0.5, h: 1.6 },
    givenParams: ['r', 'h'],
    solutionSteps: [
      'a) Diện tích xung quanh của thùng nước là:\nSxq = 2πrh = 2 · π · 0,5 · 1,6 = 1,6π ≈ 5,03 (m²).',
      'b) Thể tích của thùng nước là:\nV = πr²h = π · 0,5² · 1,6 = 0,4π (m³).',
      'Đổi 0,4π m³ = 400π dm³ = 400π lít.',
      'Làm tròn đến hàng đơn vị, thùng chứa khoảng 1257 lít nước.',
    ],
    required: true,
    sourceReference: 'HÌNH TRỤ · Ví dụ 2',
  },
] as const

export const REQUIRED_CYLINDER_EXAMPLE_IDS = CYLINDER_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
