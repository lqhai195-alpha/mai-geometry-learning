import type { GuidedExample } from './lesson'

export const SQUARE_PYRAMID_GUIDED_EXAMPLES: readonly GuidedExample[] = [
  {
    id: 'square-pyramid-example-recognition',
    title: 'Gọi tên đúng các yếu tố của hình chóp',
    description: 'Phân biệt đỉnh chóp, đáy, mặt bên, đường cao và trung đoạn trước khi dùng công thức.',
    difficulty: 'basic',
    prompt: 'Cho hình chóp tứ giác đều S.ABCD. O là giao điểm hai đường chéo AC, BD; H là trung điểm của CD.',
    params: { a: 5, h: 4 },
    givenParams: ['a', 'h'],
    learningGoal: 'Nhận ra SO và SH có vai trò khác nhau dù đều xuất phát từ đỉnh S.',
    question: 'Chỉ ra đỉnh chóp, mặt đáy, bốn mặt bên, đường cao và một trung đoạn.',
    hints: ['Đỉnh chóp là điểm chung của bốn mặt bên.', 'Đường cao vuông góc với mặt đáy; trung đoạn nằm trên một mặt bên.'],
    solutionSteps: [
      'Đỉnh chóp là S; mặt đáy là hình vuông ABCD.',
      'Bốn mặt bên là SAB, SBC, SCD và SDA.',
      'SO là đường cao của hình chóp; SH là trung đoạn của mặt bên SCD.',
    ],
    takeaway: 'SO dùng trong công thức thể tích; SH dùng trong công thức diện tích xung quanh.',
    required: true,
    sourceReference: 'KHỐI 8 / HÌNH CHÓP TỨ GIÁC ĐỀU · các yếu tố cơ bản và nhận xét',
  },
  {
    id: 'square-pyramid-example-lateral-area',
    title: 'Tính diện tích xung quanh',
    description: 'Tính nửa chu vi đáy vuông trước rồi nhân với trung đoạn.',
    difficulty: 'intermediate',
    prompt: 'Hình chóp tứ giác đều có cạnh đáy 5 cm và trung đoạn d = 6 cm.',
    params: { a: 5, d: 6 },
    givenParams: ['a', 'd'],
    learningGoal: 'Dùng đúng p là nửa chu vi đáy, không nhầm với chu vi đáy.',
    question: 'Tính diện tích xung quanh của hình chóp.',
    hints: ['Chu vi đáy bằng 4 × 5 cm.', 'Nửa chu vi đáy p = 20 ÷ 2 cm.'],
    solutionSteps: [
      'Nửa chu vi đáy: p = (4 × 5) ÷ 2 = 10 cm.',
      'Diện tích xung quanh: Sxq = p.d = 10 × 6 = 60 cm².',
    ],
    takeaway: 'Công thức Sxq = p.d dùng trung đoạn d, không dùng chiều cao SO.',
    required: true,
    sourceReference: 'KHỐI 8 / HÌNH CHÓP TỨ GIÁC ĐỀU · hình thành công thức diện tích xung quanh',
  },
  {
    id: 'square-pyramid-example-volume',
    title: 'So sánh hình chóp với lăng trụ',
    description: 'Khai thác quan hệ một phần ba giữa hai khối cùng đáy và cùng chiều cao.',
    difficulty: 'intermediate',
    prompt: 'Một hình chóp tứ giác đều có đáy vuông cạnh 6 cm, chiều cao 5 cm. So sánh với lăng trụ cùng đáy và cùng chiều cao.',
    params: { a: 6, h: 5 },
    givenParams: ['a', 'h'],
    learningGoal: 'Hiểu vì sao thể tích hình chóp bằng một phần ba thể tích lăng trụ cùng đáy, cùng chiều cao.',
    question: 'Tính diện tích đáy, thể tích lăng trụ và thể tích hình chóp.',
    hints: ['Sđáy = 6 × 6 cm².', 'Vchóp = (1/3)Sđáy.h.'],
    solutionSteps: [
      'Diện tích đáy: Sđáy = 6 × 6 = 36 cm².',
      'Thể tích lăng trụ: 36 × 5 = 180 cm³.',
      'Thể tích hình chóp: 180 ÷ 3 = 60 cm³.',
    ],
    takeaway: 'Ba hình chóp cùng đáy, cùng chiều cao có tổng thể tích bằng một lăng trụ tương ứng.',
    required: true,
    sourceReference: 'KHỐI 8 / HÌNH CHÓP TỨ GIÁC ĐỀU · thí nghiệm hình thành công thức thể tích',
  },
] as const

export const REQUIRED_SQUARE_PYRAMID_EXAMPLE_IDS = SQUARE_PYRAMID_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
