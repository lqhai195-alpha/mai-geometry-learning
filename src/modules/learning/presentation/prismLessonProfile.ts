import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'

export const PRISM_LESSON_KEYS = ['rectangular_prism', 'triangular_prism', 'quadrilateral_prism'] as const
export type PrismLessonKey = (typeof PRISM_LESSON_KEYS)[number]

export interface PrismLessonProfile {
  key: PrismLessonKey
  exploreInstruction: string
  definition: string
  vertexLabel: string
  faceLabel: string
  faceNotes: Array<{ label: string; text: string }>
  areaSteps: string[]
  areaReasoning: string
  areaFormula: string
  volumeDescription: string
  volumeReasoning: [string, string]
  volumeFormula: string
  memoryNotes: string[]
  workshopText: string
  supportsAreaUnfolding: boolean
  areaStageLabels?: readonly [string, string, string]
}

const profiles: Record<PrismLessonKey, PrismLessonProfile> = {
  rectangular_prism: {
    key: 'rectangular_prism',
    exploreInstruction: 'Nhận diện 8 đỉnh, 12 cạnh, 2 mặt đáy và 4 mặt bên của hình hộp chữ nhật.',
    definition: 'Hình hộp chữ nhật có 6 mặt là các hình chữ nhật, 8 đỉnh, 12 cạnh và 4 đường chéo; các cạnh bên song song và bằng nhau.',
    vertexLabel: 'Đỉnh A, B, C, D, A′, B′, C′, D′',
    faceLabel: 'Mặt chữ nhật',
    faceNotes: [
      { label: 'Hai mặt đáy', text: 'ABCD và A′B′C′D′ song song, bằng nhau, có diện tích ab.' },
      { label: 'Bốn mặt bên', text: 'Có kích thước a × c hoặc b × c.' },
    ],
    areaSteps: ['Trải sáu mặt của hình hộp chữ nhật, gồm hai mặt đáy và bốn mặt bên.', 'Khi tách hai mặt đáy, bốn mặt bên ghép thành một hình chữ nhật có chiều dài 2(a+b) và chiều rộng c.', 'Diện tích xung quanh bằng diện tích của hình chữ nhật đó.'],
    areaReasoning: '2(a+b) × c',
    areaFormula: 'Sxq = 2(a+b)c',
    volumeDescription: 'Người ta xếp các hộp đồ chơi dạng hình hộp chữ nhật nhỏ, có cạnh 1 dm vào một chiếc hộp carton có dạng hình hộp chữ nhật. Ta thấy có 4 lớp hình lập phương, mỗi lớp có 2 × 5 hình lập phương. Mỗi hình lập phương nhỏ cạnh 1 dm có thể tích là 1 dm³ (đề-xi-mét khối), nên thể tích hình hộp chữ nhật là 2 × 5 × 4 = 40 dm³.',
    volumeReasoning: ['Mỗi lớp: a × b = ab', 'Số lớp: c'],
    volumeFormula: 'V = abc',
    memoryNotes: ['Chú ý: a là chiều dài, b là chiều rộng, c là chiều cao.', 'Khi tính thể tích, diện tích của một hình, các kích thước của nó phải cùng đơn vị độ dài'],
    workshopText: 'Dùng thước và bìa để dựng một chiếc hộp có ba kích thước khác nhau. Đo lại chiều dài, chiều rộng, chiều cao rồi tính thể tích của hộp.',
    supportsAreaUnfolding: true,
    areaStageLabels: ['Bước 1: Hình hộp 3D', 'Bước 2: Trải sáu mặt', 'Bước 3: Tách hai đáy'],
  },
  triangular_prism: {
    key: 'triangular_prism',
    exploreInstruction: 'Nhận diện 6 đỉnh, 9 cạnh, 2 mặt đáy tam giác và 3 mặt bên hình chữ nhật.',
    definition: 'Lăng trụ đứng tam giác có hai mặt đáy là hai tam giác bằng nhau và song song; ba mặt bên là hình chữ nhật.',
    vertexLabel: 'Đỉnh A, B, C, A′, B′, C′',
    faceLabel: 'Mặt',
    faceNotes: [
      { label: 'Hai mặt đáy', text: 'ABC và A′B′C′ bằng nhau, song song.' },
      { label: 'Ba mặt bên', text: 'ABB′A′, BCC′B′ và ACC′A′ là hình chữ nhật.' },
    ],
    areaSteps: ['Trải hai đáy tam giác và ba mặt bên hình chữ nhật.', 'Tách hai mặt đáy; ba mặt bên ghép thành hình chữ nhật có chiều dài Cđáy và chiều rộng h.', 'Vì vậy Sxq = Cđáy × h.'],
    areaReasoning: 'Cđáy × h',
    areaFormula: 'Sxq = Cđáy × h',
    volumeDescription: 'Mỗi lớp có diện tích Sđáy. Xếp các lớp theo chiều cao h thì được thể tích lăng trụ.',
    volumeReasoning: ['Mỗi lớp: Sđáy', 'Chiều cao xếp lớp: h'],
    volumeFormula: 'V = Sđáy × h',
    memoryNotes: ['Sđáy là diện tích một tam giác đáy; Cđáy là chu vi tam giác đáy.', 'h là chiều cao lăng trụ, tức độ dài cạnh bên.', 'Diện tích dùng đơn vị vuông; thể tích dùng đơn vị khối.'],
    workshopText: 'Dùng bìa để dựng một lăng trụ tam giác. Đo hai mặt đáy, cạnh bên và kiểm tra các mặt bên có vuông góc với đáy hay không.',
    supportsAreaUnfolding: true,
    areaStageLabels: ['1. Lăng trụ 3D', '2. Trải 5 mặt', '3. Ghép 3 mặt bên'],
  },
  quadrilateral_prism: {
    key: 'quadrilateral_prism',
    exploreInstruction: 'Nhận diện 8 đỉnh, 12 cạnh, 2 mặt đáy tứ giác và 4 mặt bên hình chữ nhật.',
    definition: 'Lăng trụ đứng tứ giác có hai đáy là hai tứ giác bằng nhau và song song; bốn cạnh bên vuông góc với đáy và bốn mặt bên là hình chữ nhật.',
    vertexLabel: 'Đỉnh A, B, C, D, A′, B′, C′, D′',
    faceLabel: 'Mặt',
    faceNotes: [
      { label: 'Hai mặt đáy', text: 'ABCD và A′B′C′D′ là hai tứ giác bằng nhau, nằm trên hai mặt phẳng song song.' },
      { label: 'Bốn mặt bên', text: 'ABB′A′, BCC′B′, CDD′C′ và DAA′D′ đều là hình chữ nhật.' },
    ],
    areaSteps: ['Trải hai đáy tứ giác và bốn mặt bên hình chữ nhật.', 'Tách hai mặt đáy; bốn mặt bên ghép thành hình chữ nhật có chiều dài Cđáy và chiều rộng h.', 'Vì vậy Sxq = Cđáy × h.'],
    areaReasoning: 'Cđáy × h',
    areaFormula: 'Sxq = Cđáy × h',
    volumeDescription: 'Mỗi lớp cắt song song với đáy có diện tích Sđáy. Xếp các lớp theo chiều cao h thì được thể tích lăng trụ.',
    volumeReasoning: ['Mỗi lớp: Sđáy', 'Chiều cao xếp lớp: h'],
    volumeFormula: 'V = Sđáy × h',
    memoryNotes: ['Sđáy là diện tích một tứ giác đáy; Cđáy là chu vi tứ giác đáy.', 'h là chiều cao lăng trụ, bằng độ dài mỗi cạnh bên.', 'Hình hộp chữ nhật là trường hợp riêng khi đáy là hình chữ nhật.'],
    workshopText: 'Dùng bìa dựng một lăng trụ đứng có đáy là hình thang. Đo bốn cạnh đáy, tính chu vi rồi kiểm tra diện tích bốn mặt bên có bằng Cđáy × h hay không.',
    supportsAreaUnfolding: true,
    areaStageLabels: ['1. Lăng trụ 3D', '2. Trải 6 mặt', '3. Ghép 4 mặt bên'],
  },
}

export function isPrismLessonKey(value: CoreLessonKey): value is PrismLessonKey {
  return (PRISM_LESSON_KEYS as readonly CoreLessonKey[]).includes(value)
}

export function getPrismLessonProfile(value: CoreLessonKey): PrismLessonProfile | null {
  return isPrismLessonKey(value) ? profiles[value] : null
}
