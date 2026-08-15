import type { GuidedExample } from './lesson'

export const CUBE_GUIDED_EXAMPLES: readonly GuidedExample[] = [
  {
    id: 'cube-example-fabric-box',
    title: 'Chiếc hộp bọc vải cạnh 30 cm',
    description: 'Tách phần vải thành bốn mặt bên và một mặt đáy.',
    difficulty: 'intermediate',
    prompt: 'Bạn Thanh làm một chiếc hộp đựng đồ hình lập phương cạnh 30 cm. Đáy và các mặt xung quanh được bọc vải, phần mép nối không đáng kể.',
    params: { a: 30 },
    givenParams: ['a'],
    learningGoal: 'Biết chọn đúng những mặt được phủ thay vì tự động dùng diện tích toàn phần.',
    question: 'Diện tích vải cần dùng là bao nhiêu?',
    hints: [
      'Vải phủ bốn mặt bên và một mặt đáy, tổng cộng năm mặt vuông.',
      'Tính Sxq = 4a² rồi cộng thêm Smặt = a².',
    ],
    solutionSteps: [
      'Diện tích xung quanh: Sxq = 4 × 30² = 3 600 cm².',
      'Diện tích một mặt đáy: Smặt = 30² = 900 cm².',
      'Diện tích vải cần dùng: 3 600 + 900 = 4 500 cm².',
    ],
    takeaway: 'Đọc kỹ phần nào của vật được phủ để chọn 4a², 5a² hay 6a².',
    required: true,
    sourceReference: 'HÌNH LẬP PHƯƠNG (7 mục) - Ví dụ 1',
  },
  {
    id: 'cube-example-storage-box',
    title: 'Hộp đựng đồ phủ kín cạnh 40 cm',
    description: 'Kết hợp thể tích và diện tích toàn phần trong cùng một tình huống.',
    difficulty: 'intermediate',
    prompt: 'Một chiếc hộp đựng đồ đa năng có dạng hình lập phương cạnh 40 cm. Bên ngoài hộp được phủ vải toàn bộ.',
    params: { a: 40 },
    givenParams: ['a'],
    learningGoal: 'Phân biệt đơn vị khối của thể tích với đơn vị vuông của diện tích phủ.',
    question: 'Tính thể tích hộp và diện tích vải phủ toàn bộ mặt ngoài.',
    hints: [
      'Thể tích dùng V = a³.',
      'Phủ toàn bộ sáu mặt nên dùng Stp = 6a².',
    ],
    solutionSteps: [
      'Thể tích: V = 40³ = 40 × 40 × 40 = 64 000 cm³.',
      'Diện tích toàn phần: Stp = 6 × 40².',
      'Vậy diện tích vải là 6 × 1 600 = 9 600 cm².',
    ],
    takeaway: 'Thể tích dùng cm³; diện tích phủ dùng cm².',
    required: true,
    sourceReference: 'HÌNH LẬP PHƯƠNG (7 mục) - Ví dụ 2',
  },
  {
    id: 'cube-example-ice-tray',
    title: 'Khay đá 18 ngăn cạnh 2 cm',
    description: 'Tính thể tích một ngăn rồi nhân với số ngăn bằng nhau.',
    difficulty: 'intermediate',
    prompt: 'Một chiếc khay có 18 ngăn nhỏ hình lập phương, mỗi ngăn có cạnh 2 cm. Các ngăn đều được đổ đầy nước để làm đá.',
    params: { a: 2, count: 18 },
    givenParams: ['a'],
    learningGoal: 'Vận dụng thể tích hình lập phương cho nhiều vật giống nhau.',
    question: 'Tổng thể tích của toàn bộ 18 viên đá là bao nhiêu?',
    hints: [
      'Tính thể tích một ngăn bằng 2³.',
      'Nhân thể tích một ngăn với 18.',
    ],
    solutionSteps: [
      'Thể tích một viên đá: V₁ = 2³ = 8 cm³.',
      'Có 18 ngăn bằng nhau nên tổng thể tích là 18 × 8.',
      'Vậy tổng thể tích là 144 cm³.',
    ],
    takeaway: 'Với nhiều khối giống nhau: tính một khối trước, rồi nhân số lượng.',
    required: true,
    sourceReference: 'HÌNH LẬP PHƯƠNG (7 mục) - Ví dụ 3',
  },
] as const

export const REQUIRED_CUBE_EXAMPLE_IDS = CUBE_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
