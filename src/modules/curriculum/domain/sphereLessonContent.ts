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
    id: 'sphere-example-recognition',
    title: 'Phân biệt mặt cầu và hình cầu',
    description: 'Nhận biết đúng bề mặt và phần không gian bên trong trước khi dùng công thức.',
    difficulty: 'basic',
    prompt: 'Cho nửa đường tròn tâm O, đường kính AB. Điểm M nằm trên nửa đường tròn. Quay hình này quanh AB.',
    params: { r: 3 },
    givenParams: ['r'],
    learningGoal: 'Phân biệt kết quả khi quay đường biên với kết quả khi quay cả miền bên trong.',
    question: 'Mặt cầu, hình cầu, tâm, bán kính và đường kính được xác định như thế nào?',
    hints: ['Đường biên quay tạo bề mặt.', 'Cả miền quay tạo phần không gian bên trong.'],
    solutionSteps: [
      'Nửa đường tròn quay quanh AB tạo thành mặt cầu.',
      'Nửa hình tròn quay quanh AB tạo thành hình cầu.',
      'O là tâm; OM = OA = OB = R là các bán kính; AB = 2R là đường kính.',
    ],
    takeaway: 'Mặt cầu chỉ là lớp bề mặt cong; hình cầu gồm cả mặt cầu và phần không gian bên trong.',
    required: true,
    sourceReference: 'KHỐI 9 / HÌNH CẦU · các yếu tố cơ bản',
  },
  {
    id: 'sphere-example-surface-area',
    title: 'So sánh với hình tròn bán kính 2R',
    description: 'Hình thành công thức diện tích mặt cầu từ một hình tròn quen thuộc.',
    difficulty: 'intermediate',
    prompt: 'Một mặt cầu có bán kính R = 3 cm.',
    params: { r: 3 },
    givenParams: ['r'],
    learningGoal: 'Hiểu diện tích mặt cầu bằng diện tích hình tròn bán kính 2R.',
    question: 'Tính diện tích mặt cầu.',
    hints: ['Dùng công thức S = 4πR².', 'Bình phương bán kính trước khi nhân 4π.'],
    solutionSteps: [
      'Thay R = 3 cm vào công thức S = 4πR².',
      'S = 4π × 3² = 36π cm².',
      'Nếu lấy π ≈ 3,14 thì S ≈ 113,04 cm².',
    ],
    takeaway: 'Diện tích mặt cầu dùng R² và đơn vị vuông.',
    required: true,
    sourceReference: 'KHỐI 9 / HÌNH CẦU · hình thành công thức diện tích mặt cầu',
  },
  {
    id: 'sphere-example-volume',
    title: 'So sánh với hình trụ ngoại tiếp',
    description: 'Dùng tỉ số hai phần ba để tính thể tích hình cầu.',
    difficulty: 'intermediate',
    prompt: 'Một hình cầu bán kính R = 6 cm nằm khít trong hình trụ bán kính R, chiều cao 2R.',
    params: { r: 6 },
    givenParams: ['r'],
    learningGoal: 'Hiểu hình cầu chiếm 2/3 thể tích hình trụ ngoại tiếp.',
    question: 'Tính thể tích hình cầu.',
    hints: ['Vtrụ = πR² × 2R.', 'Vcầu = (2/3)Vtrụ.'],
    solutionSteps: [
      'Thể tích hình trụ ngoại tiếp: Vtrụ = π × 6² × 12 = 432π cm³.',
      'Thể tích hình cầu: V = (2/3) × 432π = 288π cm³.',
      'Nếu lấy π ≈ 3,14 thì V ≈ 904,32 cm³.',
    ],
    takeaway: 'Thể tích hình cầu dùng R³; khi so với hình trụ ngoại tiếp, nhớ hệ số 2/3.',
    required: true,
    sourceReference: 'KHỐI 9 / HÌNH CẦU · hình thành công thức thể tích',
  },
] as const

export const REQUIRED_SPHERE_EXAMPLE_IDS = SPHERE_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
