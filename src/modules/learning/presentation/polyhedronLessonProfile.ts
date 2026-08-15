import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'
import {
  getPrismLessonProfile,
  isPrismLessonKey,
  type PrismLessonProfile,
} from './prismLessonProfile'

export const POLYHEDRON_LESSON_KEYS = [
  'rectangular_prism',
  'triangular_prism',
  'quadrilateral_prism',
  'triangular_pyramid',
  'square_pyramid',
] as const

export type PolyhedronLessonKey = (typeof POLYHEDRON_LESSON_KEYS)[number]

export type PolyhedronLessonProfile = Omit<PrismLessonProfile, 'key'> & {
  key: PolyhedronLessonKey
  family: 'prism' | 'pyramid'
  volumeVisualization: 'layer-fill' | 'one-third-comparison'
}

const triangularPyramidProfile: PolyhedronLessonProfile = {
  key: 'triangular_pyramid',
  family: 'pyramid',
  volumeVisualization: 'one-third-comparison',
  exploreInstruction: 'Nhận diện đỉnh S, ba đỉnh đáy, 6 cạnh, mặt đáy ABC, 3 mặt bên, đường cao SO và trung đoạn SH.',
  definition: 'Hình chóp tam giác đều S.ABC có đáy ABC là tam giác đều; ba mặt bên là các tam giác cân bằng nhau và chung đỉnh S.',
  vertexLabel: 'Đỉnh chóp S và các đỉnh đáy A, B, C',
  faceLabel: 'Mặt',
  faceNotes: [
    { label: 'Mặt đáy', text: 'ABC là tam giác đều.' },
    { label: 'Ba mặt bên', text: 'SAB, SBC và SAC là các tam giác cân bằng nhau, chung đỉnh S.' },
    { label: 'Hai đoạn cần phân biệt', text: 'SO là đường cao của hình chóp; SH là trung đoạn của một mặt bên.' },
  ],
  areaSteps: [
    'Ba mặt bên là ba tam giác cân bằng nhau, cùng có chiều cao mặt bên là trung đoạn d.',
    'Tổng ba cạnh đáy bằng chu vi đáy; một nửa chu vi đáy được ký hiệu là p.',
    'Vì vậy Sxq = p × d.',
  ],
  areaReasoning: 'p × d',
  areaFormula: 'Sxq = p.d',
  volumeDescription: 'So sánh với một lăng trụ đứng có cùng đáy và cùng chiều cao: ba lần đổ đầy hình chóp mới làm đầy lăng trụ.',
  volumeReasoning: ['Vchóp = 1/3 Vlăng trụ', 'Vlăng trụ = Sđáy × h'],
  volumeFormula: 'V = (1/3)Sđáy.h',
  memoryNotes: [
    'p là nửa chu vi tam giác đáy; d = SH là trung đoạn của mặt bên.',
    'h = SO là chiều cao vuông góc từ đỉnh S xuống mặt đáy, không phải cạnh bên hay trung đoạn.',
    'Khi tính diện tích và thể tích, mọi kích thước phải được đổi về cùng một đơn vị độ dài.',
  ],
  workshopText: 'Dựng một hình chóp tam giác đều bằng bìa. Đánh dấu đỉnh S, đáy ABC, chân đường cao O và trung điểm H của AB; sau đó kiểm tra sự khác nhau giữa SO và SH.',
  supportsAreaUnfolding: false,
}

const squarePyramidProfile: PolyhedronLessonProfile = {
  key: 'square_pyramid',
  family: 'pyramid',
  volumeVisualization: 'one-third-comparison',
  exploreInstruction: 'Nhận diện đỉnh S, bốn đỉnh đáy, 8 cạnh, mặt đáy ABCD, 4 mặt bên, đường cao SO và trung đoạn SH.',
  definition: 'Hình chóp tứ giác đều S.ABCD có đáy ABCD là hình vuông; bốn mặt bên là các tam giác cân bằng nhau và chung đỉnh S.',
  vertexLabel: 'Đỉnh chóp S và các đỉnh đáy A, B, C, D',
  faceLabel: 'Mặt',
  faceNotes: [
    { label: 'Mặt đáy', text: 'ABCD là hình vuông; O là giao điểm hai đường chéo AC và BD.' },
    { label: 'Bốn mặt bên', text: 'SAB, SBC, SCD và SDA là các tam giác cân bằng nhau, chung đỉnh S.' },
    { label: 'Hai đoạn cần phân biệt', text: 'SO là đường cao của hình chóp; SH là trung đoạn của mặt bên SCD.' },
  ],
  areaSteps: [
    'Bốn mặt bên là bốn tam giác cân bằng nhau, cùng có chiều cao mặt bên là trung đoạn d.',
    'Tổng bốn cạnh đáy bằng chu vi hình vuông; một nửa chu vi đáy được ký hiệu là p.',
    'Vì vậy Sxq = p × d.',
  ],
  areaReasoning: 'p × d',
  areaFormula: 'Sxq = p.d',
  volumeDescription: 'So sánh với một lăng trụ đứng có cùng đáy vuông và cùng chiều cao: ba lần đổ đầy hình chóp mới làm đầy lăng trụ.',
  volumeReasoning: ['Vchóp = 1/3 Vlăng trụ', 'Vlăng trụ = Sđáy × h'],
  volumeFormula: 'V = (1/3)Sđáy.h',
  memoryNotes: [
    'p là nửa chu vi hình vuông đáy; d = SH là trung đoạn của mặt bên.',
    'h = SO là chiều cao vuông góc từ đỉnh S xuống giao điểm O của hai đường chéo đáy.',
    'Khi tính diện tích và thể tích, mọi kích thước phải được đổi về cùng một đơn vị độ dài.',
  ],
  workshopText: 'Dựng một hình chóp tứ giác đều bằng bìa. Đánh dấu đỉnh S, đáy vuông ABCD, giao điểm O của hai đường chéo và trung điểm H của CD; sau đó kiểm tra sự khác nhau giữa SO và SH.',
  supportsAreaUnfolding: false,
}

export function isPolyhedronLessonKey(value: CoreLessonKey): value is PolyhedronLessonKey {
  return (POLYHEDRON_LESSON_KEYS as readonly CoreLessonKey[]).includes(value)
}

export function getPolyhedronLessonProfile(value: CoreLessonKey): PolyhedronLessonProfile | null {
  if (value === 'triangular_pyramid') return triangularPyramidProfile
  if (value === 'square_pyramid') return squarePyramidProfile
  if (!isPrismLessonKey(value)) return null
  const profile = getPrismLessonProfile(value)
  return profile ? {
    ...profile,
    family: 'prism',
    volumeVisualization: 'layer-fill',
  } : null
}
