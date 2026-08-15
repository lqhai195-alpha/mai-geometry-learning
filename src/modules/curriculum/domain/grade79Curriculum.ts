import type { LessonBand, LessonFormula } from './lesson'

export interface Grade79LessonProfile {
  title: string
  shortTitle: string
  band: LessonBand
  description: string
  formulas: LessonFormula[]
  sourceDocument: string
}

export const GRADE_7_9_LESSON_PROFILES = {
  rectangular_prism: {
    title: 'Hình hộp chữ nhật',
    shortTitle: 'Hộp chữ nhật',
    band: 'grade-7',
    description: 'Nhận biết hai mặt đáy, bốn mặt bên, đường chéo và tính diện tích, thể tích.',
    sourceDocument: 'KHỐI 7 / HÌNH HỘP CHỮ NHẬT',
    formulas: [
      {
        id: 'lateral-area',
        label: 'Diện tích xung quanh',
        description: 'Bằng chu vi đáy nhân chiều cao.',
        plainText: 'Sxq = 2(a + b)h',
        latex: 'S_{xq} = 2(a+b)h',
      },
      {
        id: 'volume',
        label: 'Thể tích',
        description: 'Bằng diện tích đáy nhân chiều cao.',
        plainText: 'V = abh',
        latex: 'V = abh',
      },
    ],
  },
  cube: {
    title: 'Hình lập phương',
    shortTitle: 'Lập phương',
    band: 'grade-7',
    description: 'Xem hình lập phương như hình hộp chữ nhật có ba kích thước bằng nhau.',
    sourceDocument: 'KHỐI 7 / HÌNH LẬP PHƯƠNG',
    formulas: [
      {
        id: 'face-area',
        label: 'Diện tích một mặt',
        description: 'Mỗi mặt là một hình vuông cạnh a.',
        plainText: 'Smặt = a²',
        latex: 'S_{mặt} = a^2',
      },
      {
        id: 'lateral-area',
        label: 'Diện tích xung quanh',
        description: 'Bằng bốn lần diện tích một mặt.',
        plainText: 'Sxq = 4a²',
        latex: 'S_{xq} = 4a^2',
      },
      {
        id: 'total-area',
        label: 'Diện tích toàn phần',
        description: 'Bằng tổng diện tích của sáu mặt vuông.',
        plainText: 'Stp = 6a²',
        latex: 'S_{tp} = 6a^2',
      },
      {
        id: 'volume',
        label: 'Thể tích',
        description: 'Bằng lập phương độ dài cạnh.',
        plainText: 'V = a³',
        latex: 'V = a^3',
      },
    ],
  },
  triangular_prism: {
    title: 'Hình lăng trụ đứng tam giác',
    shortTitle: 'Lăng trụ đứng tam giác',
    band: 'grade-7',
    description: 'Hiểu hai đáy song song, các mặt bên chữ nhật và chiều cao là độ dài cạnh bên.',
    sourceDocument: 'KHỐI 7 / HÌNH LĂNG TRỤ ĐỨNG TAM GIÁC',
    formulas: [
      {
        id: 'lateral-area',
        label: 'Diện tích xung quanh',
        description: 'Bằng chu vi đáy nhân chiều cao lăng trụ.',
        plainText: 'Sxq = Cđáy.h',
        latex: 'S_{xq} = C_{đáy}h',
      },
      {
        id: 'volume',
        label: 'Thể tích',
        description: 'Bằng diện tích đáy nhân chiều cao lăng trụ.',
        plainText: 'V = Sđáy.h',
        latex: 'V = S_{đáy}h',
      },
    ],
  },
  quadrilateral_prism: {
    title: 'Hình lăng trụ đứng tứ giác',
    shortTitle: 'Lăng trụ đứng tứ giác',
    band: 'grade-7',
    description: 'Nhận biết hai đáy tứ giác bằng nhau, các cạnh bên vuông góc với đáy và vận dụng công thức lăng trụ đứng.',
    sourceDocument: 'KHỐI 7 / HÌNH LĂNG TRỤ ĐỨNG TỨ GIÁC',
    formulas: [
      {
        id: 'lateral-area',
        label: 'Diện tích xung quanh',
        description: 'Bằng chu vi đáy nhân chiều cao lăng trụ.',
        plainText: 'Sxq = Cđáy.h',
        latex: 'S_{xq} = C_{đáy}h',
      },
      {
        id: 'total-area',
        label: 'Diện tích toàn phần',
        description: 'Bằng diện tích xung quanh cộng diện tích hai đáy.',
        plainText: 'Stp = Sxq + 2Sđáy',
        latex: 'S_{tp} = S_{xq} + 2S_{đáy}',
      },
      {
        id: 'volume',
        label: 'Thể tích',
        description: 'Bằng diện tích đáy nhân chiều cao lăng trụ.',
        plainText: 'V = Sđáy.h',
        latex: 'V = S_{đáy}h',
      },
    ],
  },
  triangular_pyramid: {
    title: 'Hình chóp tam giác đều',
    shortTitle: 'Chóp tam giác đều',
    band: 'grade-8',
    description: 'Nhận biết đáy tam giác đều, đường cao, trung đoạn và các mặt bên cân bằng nhau.',
    sourceDocument: 'KHỐI 8 / HÌNH CHÓP TAM GIÁC ĐỀU',
    formulas: [
      {
        id: 'lateral-area',
        label: 'Diện tích xung quanh',
        description: 'Bằng nửa chu vi đáy nhân trung đoạn.',
        plainText: 'Sxq = p.d',
        latex: 'S_{xq} = p d',
      },
      {
        id: 'volume',
        label: 'Thể tích',
        description: 'Bằng một phần ba diện tích đáy nhân chiều cao.',
        plainText: 'V = (1/3)Sđáy.h',
        latex: 'V = \\dfrac{1}{3}S_{đáy}h',
      },
    ],
  },
  square_pyramid: {
    title: 'Hình chóp tứ giác đều',
    shortTitle: 'Chóp tứ giác đều',
    band: 'grade-8',
    description: 'Nhận biết đáy vuông, chân đường cao tại giao điểm hai đường chéo và trung đoạn.',
    sourceDocument: 'KHỐI 8 / HÌNH CHÓP TỨ GIÁC ĐỀU',
    formulas: [
      {
        id: 'lateral-area',
        label: 'Diện tích xung quanh',
        description: 'Bằng nửa chu vi đáy nhân trung đoạn.',
        plainText: 'Sxq = p.d',
        latex: 'S_{xq} = p d',
      },
      {
        id: 'volume',
        label: 'Thể tích',
        description: 'Bằng một phần ba diện tích đáy nhân chiều cao.',
        plainText: 'V = (1/3)Sđáy.h',
        latex: 'V = \\dfrac{1}{3}S_{đáy}h',
      },
    ],
  },
  cylinder: {
    title: 'Hình trụ',
    shortTitle: 'Hình trụ',
    band: 'grade-9',
    description: 'Liên hệ hai đáy tròn bằng nhau, đường sinh, chiều cao và hình chữ nhật khai triển.',
    sourceDocument: 'KHỐI 9 / HÌNH TRỤ',
    formulas: [
      {
        id: 'lateral-area',
        label: 'Diện tích xung quanh',
        description: 'Bằng chu vi đáy nhân chiều cao.',
        plainText: 'Sxq = 2πRh',
        latex: 'S_{xq} = 2\\pi R h',
      },
      {
        id: 'volume',
        label: 'Thể tích',
        description: 'Bằng diện tích đáy nhân chiều cao.',
        plainText: 'V = πR²h',
        latex: 'V = \\pi R^2 h',
      },
    ],
  },
  cone: {
    title: 'Hình nón',
    shortTitle: 'Hình nón',
    band: 'grade-9',
    description: 'Phân biệt đỉnh, đáy tròn, bán kính, đường cao, đường sinh và hình quạt khai triển.',
    sourceDocument: 'KHỐI 9 / HÌNH NÓN',
    formulas: [
      {
        id: 'lateral-area',
        label: 'Diện tích xung quanh',
        description: 'Bằng tích của π, bán kính đáy và đường sinh.',
        plainText: 'Sxq = πRl',
        latex: 'S_{xq} = \\pi R l',
      },
      {
        id: 'volume',
        label: 'Thể tích',
        description: 'Bằng một phần ba diện tích đáy nhân chiều cao.',
        plainText: 'V = (1/3)πR²h',
        latex: 'V = \\dfrac{1}{3}\\pi R^2 h',
      },
    ],
  },
  sphere: {
    title: 'Hình cầu',
    shortTitle: 'Hình cầu',
    band: 'grade-9',
    description: 'Phân biệt mặt cầu và hình cầu, xác định tâm, bán kính, diện tích và thể tích.',
    sourceDocument: 'KHỐI 9 / HÌNH CẦU',
    formulas: [
      {
        id: 'surface-area',
        label: 'Diện tích mặt cầu',
        description: 'Bằng bốn lần diện tích hình tròn có cùng bán kính.',
        plainText: 'S = 4πR²',
        latex: 'S = 4\\pi R^2',
      },
      {
        id: 'volume',
        label: 'Thể tích hình cầu',
        description: 'Bằng bốn phần ba tích của π với lập phương bán kính.',
        plainText: 'V = (4/3)πR³',
        latex: 'V = \\dfrac{4}{3}\\pi R^3',
      },
    ],
  },
} as const satisfies Record<string, Grade79LessonProfile>

export const GRADE_7_9_CURRICULUM_GAPS = [] as const
