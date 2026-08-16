import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'
import {
  POLYHEDRON_LESSON_KEYS,
  getPolyhedronLessonProfile,
  type PolyhedronLessonProfile,
} from './polyhedronLessonProfile'

export const INTERACTIVE_LESSON_KEYS = [...POLYHEDRON_LESSON_KEYS, 'cylinder', 'cone', 'sphere'] as const
export type InteractiveLessonKey = (typeof INTERACTIVE_LESSON_KEYS)[number]

export type InteractiveLessonProfile = Omit<PolyhedronLessonProfile, 'key' | 'family' | 'volumeVisualization'> & {
  key: InteractiveLessonKey
  family: 'prism' | 'pyramid' | 'cylinder' | 'cone' | 'sphere'
  volumeVisualization: 'layer-fill' | 'one-third-comparison' | 'continuous-fill' | 'two-thirds-comparison'
  topologyStats?: Array<{
    label: string
    detail: string
    value: 'vertices' | 'edges' | 'faces'
  }>
  areaStageLabels?: readonly [string, string, string]
  areaTabLabel?: string
  areaFormulaId?: string
  auxiliaryLayerLabel?: string
}

const cylinderProfile: InteractiveLessonProfile = {
  key: 'cylinder',
  family: 'cylinder',
  volumeVisualization: 'continuous-fill',
  exploreInstruction: 'Nhận diện hai đáy tròn bằng nhau, tâm O và O′, bán kính R, đường sinh AB, CD và chiều cao OO′.',
  definition: 'Hình trụ có hai đáy là hai hình tròn bằng nhau nằm trên hai mặt phẳng song song; mặt xung quanh là một mặt cong và không có đỉnh hay cạnh của đa diện.',
  vertexLabel: 'Hình trụ không có đỉnh',
  faceLabel: 'Hai đáy tròn và một mặt xung quanh',
  faceNotes: [
    { label: 'Hai mặt đáy', text: 'Hai hình tròn tâm O và O′ bằng nhau, song song, cùng bán kính R.' },
    { label: 'Đường sinh', text: 'AB và CD song song, bằng nhau; độ dài mỗi đường sinh bằng chiều cao h.' },
    { label: 'Hai kích thước chính', text: 'R là bán kính đáy; OO′ = h là chiều cao vuông góc giữa hai mặt đáy.' },
  ],
  areaSteps: [
    'Cắt mặt xung quanh theo một đường sinh rồi trải phẳng, ta được một hình chữ nhật.',
    'Chiều dài hình chữ nhật bằng chu vi đáy C = 2πR; chiều rộng bằng chiều cao h.',
    'Vì vậy Sxq = C.h = 2πRh.',
  ],
  areaReasoning: '2πR × h',
  areaFormula: 'Sxq = 2πRh',
  volumeDescription: 'Mỗi lớp cắt song song với đáy là một hình tròn có diện tích πR². Khi nước dâng đến chiều cao h, thể tích bằng diện tích đáy nhân chiều cao.',
  volumeReasoning: ['Sđáy = πR²', 'V = Sđáy × h'],
  volumeFormula: 'V = πR²h',
  memoryNotes: [
    'R là bán kính đáy; nếu đề bài cho đường kính d thì R = d/2.',
    'h = OO′ cũng bằng độ dài một đường sinh như AB hoặc CD.',
    'Diện tích dùng đơn vị vuông, thể tích dùng đơn vị khối; mọi kích thước phải cùng đơn vị độ dài.',
  ],
  workshopText: 'Dùng một hình chữ nhật và hai hình tròn bằng nhau để tạo mô hình lon hình trụ. Đo R, h rồi so sánh diện tích hình chữ nhật với 2πRh.',
  supportsAreaUnfolding: true,
  topologyStats: [
    { label: 'Đỉnh', detail: 'Hình trụ không có đỉnh', value: 'vertices' },
    { label: 'Cạnh', detail: 'Không có cạnh thẳng như đa diện', value: 'edges' },
    { label: 'Mặt', detail: '2 đáy tròn · 1 mặt xung quanh', value: 'faces' },
  ],
  areaStageLabels: ['1. Hình trụ', '2. Trải mặt cong', '3. Giữ hình chữ nhật'],
  auxiliaryLayerLabel: 'Tâm, bán kính & đường sinh',
}

const coneProfile: InteractiveLessonProfile = {
  key: 'cone',
  family: 'cone',
  volumeVisualization: 'one-third-comparison',
  exploreInstruction: 'Nhận diện đỉnh S, đáy tròn tâm O, bán kính OA = R, đường cao SO = h và các đường sinh SA, SB = l.',
  definition: 'Hình nón có một đỉnh S, một đáy hình tròn tâm O và một mặt xung quanh cong; SO vuông góc với đáy, còn SA và SB là các đường sinh.',
  vertexLabel: 'Đỉnh S',
  faceLabel: 'Một đáy tròn và một mặt xung quanh',
  faceNotes: [
    { label: 'Mặt đáy', text: 'Đáy là hình tròn tâm O; OA = R là một bán kính đáy.' },
    { label: 'Đường cao và đường sinh', text: 'SO = h vuông góc với đáy; SA = SB = l nằm trên mặt xung quanh.' },
    { label: 'Hình khai triển', text: 'Mặt xung quanh trải phẳng thành hình quạt bán kính l, có cung dài bằng chu vi đáy 2πR.' },
  ],
  areaSteps: [
    'Cắt mặt xung quanh theo một đường sinh rồi trải phẳng, ta được một hình quạt bán kính l.',
    'Độ dài cung của hình quạt bằng chu vi đường tròn đáy 2πR.',
    'Từ diện tích hình quạt, suy ra Sxq = πRl.',
  ],
  areaReasoning: '(1/2) × l × 2πR',
  areaFormula: 'Sxq = πRl',
  volumeDescription: 'So sánh với một hình trụ có cùng bán kính đáy R và chiều cao h: đổ đầy hình nón ba lần thì vừa đầy hình trụ.',
  volumeReasoning: ['Vnón = 1/3 Vtrụ', 'Vtrụ = πR²h'],
  volumeFormula: 'V = (1/3)πR²h',
  memoryNotes: [
    'R = OA là bán kính đáy; h = SO là chiều cao; l = SA = SB là đường sinh.',
    'Diện tích xung quanh dùng đường sinh l, còn thể tích dùng chiều cao h.',
    'Trong tam giác vuông SOA: l² = R² + h²; mọi kích thước phải cùng đơn vị độ dài.',
  ],
  workshopText: 'Dùng một hình quạt và một hình tròn để tạo mô hình nón bằng bìa. Đánh dấu S, O, A; đo R, h, l rồi kiểm tra l² = R² + h².',
  supportsAreaUnfolding: true,
  topologyStats: [
    { label: 'Đỉnh', detail: 'Đỉnh nhọn S', value: 'vertices' },
    { label: 'Cạnh', detail: 'Không có cạnh thẳng như đa diện', value: 'edges' },
    { label: 'Mặt', detail: '1 đáy tròn · 1 mặt xung quanh', value: 'faces' },
  ],
  areaStageLabels: ['1. Hình nón', '2. Trải mặt cong', '3. Giữ hình quạt'],
  auxiliaryLayerLabel: 'Tâm, bán kính, đường cao & đường sinh',
}

const sphereProfile: InteractiveLessonProfile = {
  key: 'sphere',
  family: 'sphere',
  volumeVisualization: 'two-thirds-comparison',
  exploreInstruction: 'Phân biệt mặt cầu và hình cầu; nhận diện tâm O, đường kính AB = 2R, bán kính OM = R và điểm M trên mặt cầu.',
  definition: 'Khi quay nửa đường tròn quanh đường kính AB cố định, ta được một mặt cầu. Khi quay cả nửa hình tròn, phần không gian được tạo thành là hình cầu.',
  vertexLabel: 'Hình cầu không có đỉnh',
  faceLabel: 'Một mặt cầu bao quanh hình cầu',
  faceNotes: [
    { label: 'Mặt cầu', text: 'Là bề mặt cong tạo bởi nửa đường tròn quay quanh đường kính AB.' },
    { label: 'Hình cầu', text: 'Gồm mặt cầu và toàn bộ phần không gian nằm bên trong mặt cầu.' },
    { label: 'Tâm và bán kính', text: 'O là tâm; A, B, M thuộc mặt cầu; OA = OB = OM = R và AB = 2R.' },
  ],
  areaSteps: [
    'Mặt cầu không thể trải phẳng như mặt của đa diện, nên ta dùng thí nghiệm so sánh diện tích.',
    'Kết quả cho thấy diện tích mặt cầu bán kính R bằng diện tích hình tròn bán kính 2R, tức là π(2R)².',
    'Vì vậy S = π(2R)² = 4πR².',
  ],
  areaReasoning: 'π(2R)² = 4πR²',
  areaFormula: 'S = 4πR²',
  volumeDescription: 'Đặt hình cầu bán kính R khít trong cốc hình trụ bán kính R, cao 2R và đổ đầy nước. Khi nhấc hình cầu ra, cột nước còn lại cao bằng 1/3 chiều cao cốc, nên hình cầu chiếm 2/3 thể tích hình trụ.',
  volumeReasoning: ['Vcầu = (2/3)Vtrụ', 'Vtrụ = πR² × 2R'],
  volumeFormula: 'V = (4/3)πR³',
  memoryNotes: [
    'Mặt cầu chỉ là bề mặt; hình cầu gồm cả bề mặt và phần không gian bên trong.',
    'Không trải phẳng mặt cầu; công thức diện tích được rút ra từ thí nghiệm so sánh.',
    'OA = OB = OM = R là các bán kính; AB = 2R là đường kính đi qua tâm O.',
    'Diện tích dùng đơn vị vuông, thể tích dùng đơn vị khối; mọi kích thước phải cùng đơn vị độ dài.',
  ],
  workshopText: 'Dùng một quả bóng và cốc hình trụ vừa khít để mô phỏng thí nghiệm. Đo bán kính R, chiều cao cốc 2R rồi quan sát phần nước còn lại sau khi nhấc quả bóng ra.',
  supportsAreaUnfolding: false,
  topologyStats: [
    { label: 'Đỉnh', detail: 'Hình cầu không có đỉnh', value: 'vertices' },
    { label: 'Cạnh', detail: 'Hình cầu không có cạnh', value: 'edges' },
    { label: 'Mặt', detail: '1 mặt cầu cong liên tục', value: 'faces' },
  ],
  areaTabLabel: 'Diện tích mặt cầu',
  areaFormulaId: 'surface-area',
  auxiliaryLayerLabel: 'Tâm, bán kính & đường kính',
}

export function isInteractiveLessonKey(value: CoreLessonKey): value is InteractiveLessonKey {
  return (INTERACTIVE_LESSON_KEYS as readonly CoreLessonKey[]).includes(value)
}

export function getInteractiveLessonProfile(value: CoreLessonKey): InteractiveLessonProfile | null {
  if (value === 'cylinder') return cylinderProfile
  if (value === 'cone') return coneProfile
  if (value === 'sphere') return sphereProfile
  const profile = getPolyhedronLessonProfile(value)
  return profile ? { ...profile } : null
}
