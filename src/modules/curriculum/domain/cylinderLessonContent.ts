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
    id: 'cylinder-example-recognition',
    title: 'Gọi tên đúng các yếu tố của hình trụ',
    description: 'Phân biệt mặt đáy, tâm, bán kính, đường sinh và chiều cao trước khi tính.',
    difficulty: 'basic',
    prompt: 'Cho hình trụ có hai đáy tâm O và O′. A, D thuộc đáy trên; B, C thuộc đáy dưới; AB và CD là các đường sinh.',
    params: { r: 3, h: 5 },
    givenParams: ['r', 'h'],
    learningGoal: 'Nhận ra hình trụ không có đỉnh/cạnh của đa diện và gọi đúng các đoạn đặc biệt.',
    question: 'Chỉ ra hai đáy, hai tâm, một bán kính, hai đường sinh và chiều cao.',
    hints: ['Hai đáy là hai hình tròn bằng nhau.', 'Đường nối hai tâm vuông góc với hai đáy.'],
    solutionSteps: [
      'Hai mặt đáy là hai hình tròn tâm O và O′.',
      'O′A và OC là các bán kính có độ dài R.',
      'AB, CD là các đường sinh; OO′ là chiều cao h.',
    ],
    takeaway: 'Hình trụ không có đỉnh và cạnh như đa diện; các chữ cái chỉ là tâm hoặc điểm mốc để gọi tên đoạn.',
    visualAsset: '/question-bank/visual/cylinder/office-trash-bin.webp',
    required: true,
    sourceReference: 'KHỐI 9 / HÌNH TRỤ · các yếu tố cơ bản',
  },
  {
    id: 'cylinder-example-lateral-area',
    title: 'Trải mặt xung quanh thành hình chữ nhật',
    description: 'Dùng chu vi đáy và chiều cao để hình thành công thức diện tích xung quanh.',
    difficulty: 'intermediate',
    prompt: 'Một hình trụ có bán kính đáy R = 3 cm và chiều cao h = 5 cm.',
    params: { r: 3, h: 5 },
    givenParams: ['r', 'h'],
    learningGoal: 'Hiểu chiều dài hình chữ nhật triển khai bằng chu vi đường tròn đáy.',
    question: 'Tính diện tích xung quanh của hình trụ.',
    hints: ['Chu vi đáy C = 2πR.', 'Sxq = C.h.'],
    solutionSteps: [
      'Chu vi đáy: C = 2π × 3 = 6π cm.',
      'Diện tích xung quanh: Sxq = C.h = 6π × 5 = 30π cm².',
      'Nếu lấy π ≈ 3,14 thì Sxq ≈ 94,2 cm².',
    ],
    takeaway: 'Mặt xung quanh triển khai là hình chữ nhật có kích thước 2πR và h.',
    visualAsset: '/question-bank/visual/cylinder/painted-trash-bin.webp',
    required: true,
    sourceReference: 'KHỐI 9 / HÌNH TRỤ · hình thành công thức diện tích xung quanh',
  },
  {
    id: 'cylinder-example-volume',
    title: 'Tính sức chứa của một chiếc lon',
    description: 'Xem hình trụ như các lớp hình tròn bằng nhau xếp theo chiều cao.',
    difficulty: 'intermediate',
    prompt: 'Một chiếc lon dạng hình trụ có bán kính đáy R = 4 cm và chiều cao h = 10 cm.',
    params: { r: 4, h: 10 },
    givenParams: ['r', 'h'],
    learningGoal: 'Dùng đúng diện tích đáy πR² trong công thức thể tích.',
    question: 'Tính thể tích của chiếc lon.',
    hints: ['Sđáy = πR².', 'V = Sđáy.h.'],
    solutionSteps: [
      'Diện tích đáy: Sđáy = π × 4² = 16π cm².',
      'Thể tích: V = 16π × 10 = 160π cm³.',
      'Nếu lấy π ≈ 3,14 thì V ≈ 502,4 cm³.',
    ],
    takeaway: 'Bình phương bán kính trước, sau đó nhân π và chiều cao.',
    visualAsset: '/question-bank/visual/cylinder/sky-lantern.webp',
    required: true,
    sourceReference: 'KHỐI 9 / HÌNH TRỤ · hình thành công thức thể tích',
  },
  {
    id: 'cylinder-example-diameter',
    title: 'Khi đề cho đường kính',
    description: 'Đổi đường kính thành bán kính rồi mới dùng công thức.',
    difficulty: 'intermediate',
    prompt: 'Một chiếc thùng hình trụ có đường kính đáy 10 cm và chiều cao 12 cm.',
    params: { r: 5, h: 12 },
    givenParams: ['r', 'h'],
    learningGoal: 'Không nhầm đường kính với bán kính trong 2πR và πR².',
    question: 'Tính thể tích thùng theo π.',
    hints: ['R = d ÷ 2 = 5 cm.', 'Dùng V = πR²h.'],
    solutionSteps: ['Bán kính đáy: R = 10 ÷ 2 = 5 cm.', 'V = π × 5² × 12 = 300π cm³.'],
    takeaway: 'Công thức hình trụ dùng bán kính R, không dùng trực tiếp đường kính d.',
    visualAsset: '/question-bank/visual/cylinder/office-trash-bin.webp',
    required: true,
    sourceReference: 'KHỐI 9 / HÌNH TRỤ · bán kính và đường kính',
  },
  {
    id: 'cylinder-example-unit-conversion',
    title: 'Đổi đơn vị sức chứa',
    description: 'Tính thể tích hình trụ và đổi cm³ sang ml.',
    difficulty: 'advanced',
    prompt: 'Một cốc hình trụ có R = 3 cm, h = 10 cm. Lấy π ≈ 3,14. Hỏi cốc chứa khoảng bao nhiêu ml?',
    params: { r: 3, h: 10 },
    givenParams: ['r', 'h'],
    learningGoal: 'Kết nối đơn vị thể tích với sức chứa thực tế.',
    question: 'Tính thể tích gần đúng của cốc.',
    hints: ['V = πR²h.', '1 cm³ = 1 ml.'],
    solutionSteps: ['V ≈ 3,14 × 3² × 10 = 282,6 cm³.', 'Vậy cốc chứa khoảng 282,6 ml.'],
    takeaway: 'Có thể đổi trực tiếp cm³ sang ml vì hai đơn vị có cùng độ lớn.',
    visualAsset: '/question-bank/visual/cylinder/painted-trash-bin.webp',
    required: true,
    sourceReference: 'KHỐI 9 / HÌNH TRỤ · bài toán thực tế',
  },
] as const

export const REQUIRED_CYLINDER_EXAMPLE_IDS = CYLINDER_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
