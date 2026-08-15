import type { GuidedExample } from './lesson'

export const TRIANGULAR_PYRAMID_GUIDED_EXAMPLES: readonly GuidedExample[] = [
  {
    id: 'triangular-pyramid-example-recognition',
    title: 'Gọi tên đúng các yếu tố của hình chóp',
    description: 'Phân biệt đỉnh chóp, đáy, mặt bên, đường cao và trung đoạn trước khi dùng công thức.',
    difficulty: 'basic',
    prompt: 'Cho hình chóp tam giác đều S.ABC. O là chân đường cao từ S xuống đáy; H là trung điểm của AB.',
    params: { a: 5, h: 4 },
    givenParams: ['a', 'h'],
    learningGoal: 'Nhận ra SO và SH có vai trò khác nhau dù đều xuất phát từ đỉnh S.',
    question: 'Chỉ ra đỉnh chóp, mặt đáy, ba mặt bên, đường cao và một trung đoạn.',
    hints: ['Đỉnh chóp là điểm chung của ba mặt bên.', 'Đường cao vuông góc với mặt đáy; trung đoạn nằm trên một mặt bên.'],
    solutionSteps: [
      'Đỉnh chóp là S; mặt đáy là tam giác đều ABC.',
      'Ba mặt bên là SAB, SBC và SAC.',
      'SO là đường cao của hình chóp; SH là trung đoạn của mặt bên SAB.',
    ],
    takeaway: 'SO dùng trong công thức thể tích; SH dùng trong công thức diện tích xung quanh.',
    required: true,
    sourceReference: 'KHỐI 8 / HÌNH CHÓP TAM GIÁC ĐỀU · các yếu tố cơ bản và nhận xét',
  },
  {
    id: 'triangular-pyramid-example-lateral-area',
    title: 'Tính diện tích xung quanh',
    description: 'Tính nửa chu vi đáy trước rồi nhân với trung đoạn.',
    difficulty: 'intermediate',
    prompt: 'Hình chóp tam giác đều có cạnh đáy 5 cm và trung đoạn d = 6 cm.',
    params: { a: 5, d: 6 },
    givenParams: ['a', 'd'],
    learningGoal: 'Dùng đúng p là nửa chu vi đáy, không nhầm với chu vi đáy.',
    question: 'Tính diện tích xung quanh của hình chóp.',
    hints: ['Chu vi đáy bằng 3 × 5 cm.', 'Nửa chu vi đáy p = 15 ÷ 2 cm.'],
    solutionSteps: [
      'Nửa chu vi đáy: p = (3 × 5) ÷ 2 = 7,5 cm.',
      'Diện tích xung quanh: Sxq = p.d = 7,5 × 6 = 45 cm².',
    ],
    takeaway: 'Công thức Sxq = p.d dùng trung đoạn d, không dùng chiều cao SO.',
    required: true,
    sourceReference: 'KHỐI 8 / HÌNH CHÓP TAM GIÁC ĐỀU · hình thành công thức diện tích xung quanh',
  },
  {
    id: 'triangular-pyramid-example-volume',
    title: 'So sánh hình chóp với lăng trụ',
    description: 'Khai thác quan hệ một phần ba giữa hai khối cùng đáy và cùng chiều cao.',
    difficulty: 'intermediate',
    prompt: 'Một hình chóp tam giác đều và một lăng trụ đứng có cùng diện tích đáy 24 cm², cùng chiều cao 5 cm.',
    params: { baseArea: 24, h: 5 },
    givenParams: ['Sđáy', 'h'],
    learningGoal: 'Hiểu vì sao thể tích hình chóp bằng một phần ba thể tích lăng trụ cùng đáy, cùng chiều cao.',
    question: 'Tính thể tích của lăng trụ và của hình chóp.',
    hints: ['Vlăng trụ = Sđáy.h.', 'Vchóp = (1/3)Sđáy.h.'],
    solutionSteps: [
      'Thể tích lăng trụ: 24 × 5 = 120 cm³.',
      'Thể tích hình chóp: 120 ÷ 3 = 40 cm³.',
    ],
    takeaway: 'Ba hình chóp cùng đáy, cùng chiều cao có tổng thể tích bằng một lăng trụ tương ứng.',
    required: true,
    sourceReference: 'KHỐI 8 / HÌNH CHÓP TAM GIÁC ĐỀU · thí nghiệm hình thành công thức thể tích',
  },
] as const

export const REQUIRED_TRIANGULAR_PYRAMID_EXAMPLE_IDS = TRIANGULAR_PYRAMID_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
