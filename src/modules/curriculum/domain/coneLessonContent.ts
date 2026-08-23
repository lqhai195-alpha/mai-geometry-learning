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
    id: 'cone-example-recognition',
    title: 'Gọi tên đúng các yếu tố của hình nón',
    description: 'Phân biệt đỉnh, tâm đáy, bán kính, đường cao và đường sinh trước khi dùng công thức.',
    difficulty: 'basic',
    prompt: 'Cho hình nón đỉnh S, đáy là hình tròn tâm O. A và B là hai điểm trên đường tròn đáy; SO vuông góc với mặt đáy.',
    params: { r: 3, h: 4, l: 5 },
    givenParams: ['r', 'h', 'l'],
    learningGoal: 'Nhận ra đúng vai trò của S, O, OA, SO, SA và SB.',
    question: 'Chỉ ra đỉnh, đáy, bán kính, đường cao và hai đường sinh của hình nón.',
    hints: ['Đường cao đi từ đỉnh và vuông góc với đáy.', 'Đường sinh nối đỉnh với một điểm trên đường tròn đáy.'],
    solutionSteps: [
      'S là đỉnh; mặt đáy là hình tròn tâm O.',
      'OA là một bán kính đáy, có độ dài R.',
      'SO là đường cao h; SA và SB là hai đường sinh có cùng độ dài l.',
    ],
    takeaway: 'SO và SA không giống nhau: SO là đường cao bên trong, còn SA là đường sinh nằm trên mặt xung quanh.',
    visualAsset: '/question-bank/visual/cone/birthday-hat.webp',
    required: true,
    sourceReference: 'KHỐI 9 / HÌNH NÓN · các yếu tố cơ bản',
  },
  {
    id: 'cone-example-lateral-area',
    title: 'Trải mặt cong thành hình quạt',
    description: 'Dùng bán kính đáy R và đường sinh l để tính diện tích xung quanh.',
    difficulty: 'intermediate',
    prompt: 'Một hình nón có bán kính đáy R = 3 cm và đường sinh l = 5 cm.',
    params: { r: 3, h: 4, l: 5 },
    givenParams: ['r', 'l'],
    learningGoal: 'Hiểu hình quạt triển khai có bán kính l và cung dài bằng chu vi đáy 2πR.',
    question: 'Tính diện tích xung quanh của hình nón.',
    hints: ['Mặt xung quanh triển khai là một hình quạt.', 'Dùng công thức Sxq = πRl.'],
    solutionSteps: [
      'Thay R = 3 cm và l = 5 cm vào công thức.',
      'Sxq = π × 3 × 5 = 15π cm².',
      'Nếu lấy π ≈ 3,14 thì Sxq ≈ 47,1 cm².',
    ],
    takeaway: 'Diện tích xung quanh dùng đường sinh l, không dùng trực tiếp chiều cao h.',
    visualAsset: '/question-bank/visual/cone/cylinder-cone-composite.svg',
    required: true,
    sourceReference: 'KHỐI 9 / HÌNH NÓN · hình thành công thức diện tích xung quanh',
  },
  {
    id: 'cone-example-volume',
    title: 'So sánh hình nón với hình trụ',
    description: 'Ba hình nón cùng đáy và cùng chiều cao vừa làm đầy một hình trụ.',
    difficulty: 'intermediate',
    prompt: 'Một hình nón có bán kính đáy R = 3 cm và chiều cao h = 4 cm.',
    params: { r: 3, h: 4 },
    givenParams: ['r', 'h'],
    learningGoal: 'Ghi nhớ hệ số một phần ba trong công thức thể tích hình nón.',
    question: 'Tính thể tích của hình nón.',
    hints: ['Diện tích đáy là πR².', 'Thể tích hình nón bằng một phần ba diện tích đáy nhân chiều cao.'],
    solutionSteps: [
      'Diện tích đáy: Sđáy = π × 3² = 9π cm².',
      'Thể tích: V = (1/3) × 9π × 4 = 12π cm³.',
      'Nếu lấy π ≈ 3,14 thì V ≈ 37,68 cm³.',
    ],
    takeaway: 'Khi tính thể tích hình nón, luôn kiểm tra hệ số 1/3 và dùng chiều cao h, không dùng đường sinh l.',
    visualAsset: '/question-bank/visual/cone/cao-van-lau-roof.webp',
    required: true,
    sourceReference: 'KHỐI 9 / HÌNH NÓN · hình thành công thức thể tích',
  },
  {
    id: 'cone-example-find-height',
    title: 'Tìm chiều cao từ đường sinh',
    description: 'Dùng tam giác vuông tạo bởi R, h và l.',
    difficulty: 'advanced',
    prompt: 'Một hình nón có bán kính đáy R = 6 cm và đường sinh l = 10 cm.',
    params: { r: 6, h: 8, l: 10 },
    givenParams: ['r', 'l'],
    learningGoal: 'Biết suy ra chiều cao khi biết bán kính và đường sinh.',
    question: 'Tính chiều cao h của hình nón.',
    hints: ['Trong tam giác vuông SOA: l² = R² + h².', 'Suy ra h = √(l² − R²).'],
    solutionSteps: ['h² = 10² − 6² = 64.', 'h = 8 cm.'],
    takeaway: 'Đường sinh l, bán kính R và chiều cao h tạo thành một tam giác vuông.',
    visualAsset: '/question-bank/visual/cone/cylinder-cone-composite.svg',
    required: true,
    sourceReference: 'KHỐI 9 / HÌNH NÓN · quan hệ R, h, l',
  },
  {
    id: 'cone-example-real-object',
    title: 'Chiếc mũ sinh nhật',
    description: 'Nhận diện hình nón trong sản phẩm thực tế và tính phần giấy cần dùng.',
    difficulty: 'intermediate',
    prompt: 'Một chiếc mũ sinh nhật có bán kính đáy 8 cm và đường sinh 20 cm. Chỉ cần tính diện tích xung quanh phần mũ.',
    params: { r: 8, l: 20 },
    givenParams: ['r', 'l'],
    learningGoal: 'Chọn đúng diện tích xung quanh khi đáy mũ để hở.',
    question: 'Tính diện tích giấy phần mặt nón theo π.',
    hints: ['Dùng Sxq = πRl.', 'Không cộng diện tích đáy nếu mũ không có đáy.'],
    solutionSteps: ['Sxq = π × 8 × 20 = 160π cm².', 'Nếu lấy π ≈ 3,14 thì Sxq ≈ 502,4 cm².'],
    takeaway: 'Mặt nón của mũ là phần hình quạt sau khi trải phẳng.',
    visualAsset: '/question-bank/visual/cone/birthday-hat.webp',
    required: true,
    sourceReference: 'KHỐI 9 / HÌNH NÓN · bài toán thực tế',
  },
] as const

export const REQUIRED_CONE_EXAMPLE_IDS = CONE_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
