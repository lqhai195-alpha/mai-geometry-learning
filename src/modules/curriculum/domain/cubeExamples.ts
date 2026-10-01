import type { GuidedExample } from './lesson'

export const CUBE_GUIDED_EXAMPLES: readonly GuidedExample[] = [
  {
    id: 'cube-example-fabric-box',
    title: 'Hộp đựng đồ bọc vải cạnh 30 cm',
    description: 'Tính phần vải phủ bốn mặt bên và một mặt đáy của hộp.',
    difficulty: 'intermediate',
    prompt: 'Bạn Thanh làm một chiếc hộp đựng đồ hình lập phương cạnh 30 cm với khung bằng thép, đáy và các mặt xung quanh bọc vải.',
    params: { a: 30 },
    givenParams: ['a'],
    learningGoal: 'Chọn đúng các mặt được phủ vải để tính diện tích cần dùng.',
    question: 'Hỏi diện tích vải dùng để làm chiếc hộp đó là bao nhiêu? (Coi phần các mép vải khâu nối không đáng kể.)',
    solutionSteps: [
      'Diện tích xung quanh của hình lập phương là: Sxq = 4 · 30² = 3 600 (cm²).',
      'Diện tích đáy của hình lập phương là: Sđáy = 30² = 900 (cm²).',
      'Diện tích vải bạn Thanh cần dùng để làm chiếc hộp đó là: 3 600 + 900 = 4 500 (cm²).',
    ],
    visualAsset: '/question-bank/visual/cube/storage-cube.webp',
    required: true,
    sourceReference: 'HÌNH LẬP PHƯƠNG (7 mục) - Ví dụ 1',
  },
  {
    id: 'cube-example-storage-box',
    title: 'Hộp đựng đồ đa năng cạnh 40 cm',
    description: 'Tính thể tích và diện tích vải phủ toàn bộ mặt ngoài của hộp.',
    difficulty: 'intermediate',
    prompt: 'Một chiếc hộp đựng đồ đa năng có dạng hình lập phương với cạnh 40 cm, khung bằng thép, bên ngoài được phủ vải.',
    params: { a: 40 },
    givenParams: ['a'],
    learningGoal: 'Phân biệt đơn vị khối của thể tích với đơn vị vuông của diện tích phủ.',
    question: 'a) Tính thể tích của chiếc hộp.\nb) Tính diện tích vải cần để phủ toàn bộ mặt ngoài của chiếc hộp.',
    solutionSteps: [
      'a) Tính thể tích của chiếc hộp.',
      'Chiếc hộp là hình lập phương có cạnh a = 40 cm.',
      'Thể tích hình lập phương là: V = a³.',
      'Thay số: V = 40³ = 40 × 40 × 40 = 64 000 cm³.',
      'b) Diện tích vải phủ toàn bộ mặt ngoài của chiếc hộp là: S = 6a² = 6 × 40² = 6 × 1 600 = 9 600 cm².',
    ],
    visualAsset: '/question-bank/visual/cube/storage-box-40cm.webp',
    required: true,
    sourceReference: 'HÌNH LẬP PHƯƠNG (7 mục) - Ví dụ 2',
  },
] as const

export const REQUIRED_CUBE_EXAMPLE_IDS = CUBE_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
