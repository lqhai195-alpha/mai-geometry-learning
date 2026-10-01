import type { GuidedExample } from './lesson'

/** Two source-aligned examples used in the rectangular-prism lesson. */
export const RECTANGULAR_PRISM_GUIDED_EXAMPLES: readonly GuidedExample[] = [
  {
    id: 'rectangular-prism-example-plastic-tray',
    title: 'Chiếc khay nhựa hình hộp chữ nhật',
    description: 'Tính diện tích xung quanh và diện tích nhựa cần dùng cho một chiếc khay không có nắp.',
    difficulty: 'basic',
    prompt: 'Một chiếc khay nhựa đựng đồ có dạng hình hộp chữ nhật như hình dưới. Dựa vào kích thước trên hình (coi mép khay nhựa không đáng kể), em hãy tính:',
    params: { a: 27, b: 20, c: 10 },
    givenParams: ['a', 'b', 'c'],
    learningGoal: 'Nhận biết khi làm một chiếc khay cần tính bốn mặt bên và mặt đáy.',
    question: 'a) Diện tích xung quanh của chiếc khay.\nb) Diện tích nhựa để làm chiếc khay trên.',
    hints: ['Diện tích xung quanh là 2(a + b)c.', 'Chiếc khay không có nắp nên cộng thêm diện tích một mặt đáy ab.'],
    solutionSteps: [
      'a) Diện tích xung quanh của chiếc khay là: 2 × (27 + 20) × 10 = 940 cm².',
      'b) Diện tích mặt đáy của chiếc khay là: 27 × 20 = 540 cm².',
      'Diện tích nhựa để làm chiếc khay là: 940 + 540 = 1 480 cm².',
    ],
    takeaway: 'Khay không có nắp gồm diện tích xung quanh và diện tích một mặt đáy.',
    visualAsset: '/question-bank/visual/rectangular_prism/plastic-tray-27-20-10.webp',
    required: true,
    sourceReference: 'SGK · Hình 10.7 · diện tích chiếc khay nhựa',
  },
  {
    id: 'rectangular-prism-example-milk-volume',
    title: 'Hộp sữa hình hộp chữ nhật',
    description: 'Tính thể tích hộp sữa theo ba kích thước ghi trên hình.',
    difficulty: 'basic',
    prompt: 'Tính thể tích hộp sữa có dạng hình hộp chữ nhật như hình dưới.',
    params: { a: 10, b: 10, c: 15 },
    givenParams: ['a', 'b', 'c'],
    learningGoal: 'Nhận ra thể tích hình hộp chữ nhật là tích của ba kích thước.',
    question: 'Tính thể tích hộp sữa.',
    hints: ['Dùng công thức V = abc.', 'Thay a = 10 cm, b = 10 cm và c = 15 cm.'],
    solutionSteps: [
      'Thể tích hộp sữa hình hộp chữ nhật là: V = abc.',
      'V = 10 × 10 × 15 = 1 500 cm³.',
    ],
    takeaway: 'Muốn tính thể tích hình hộp chữ nhật, nhân chiều dài với chiều rộng và chiều cao.',
    visualAsset: '/question-bank/visual/rectangular_prism/milk-box-10-10-15.webp',
    required: true,
    sourceReference: 'SGK · Hình 10.9 · thể tích hộp sữa',
  },
] as const

export const REQUIRED_RECTANGULAR_PRISM_EXAMPLE_IDS = RECTANGULAR_PRISM_GUIDED_EXAMPLES
  .filter((example) => example.required)
  .map((example) => example.id)
