import { lessonFormulaAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const TRIANGULAR_PYRAMID_FORMULA_NARRATION_REVISION = 4
export type TriangularPyramidFormulaNarrationId = 'lateral-area' | 'volume'

const speech: Record<TriangularPyramidFormulaNarrationId, string> = {
  'lateral-area': 'Diện tích xung quanh của hình chóp tam giác đều bằng nửa chu vi đáy nhân với trung đoạn. Công thức là S xung quanh bằng p nhân d; với p là nửa chu vi tam giác đáy và d là độ dài trung đoạn.',
  volume: 'Thể tích của hình chóp tam giác đều bằng một phần ba diện tích đáy nhân với chiều cao. Công thức là vê bằng một phần ba nhân S đáy nhân h; với S đáy là diện tích tam giác đáy và h là chiều cao hình chóp.',
}

export const TRIANGULAR_PYRAMID_FORMULA_NARRATIONS = (Object.entries(speech) as Array<[TriangularPyramidFormulaNarrationId, string]>).map(([id, speechText]) => ({
  id,
  speechText,
  audioSrc: lessonFormulaAudioSrc('triangular_pyramid', id, TRIANGULAR_PYRAMID_FORMULA_NARRATION_REVISION),
}))

const byId = new Map(TRIANGULAR_PYRAMID_FORMULA_NARRATIONS.map((entry) => [entry.id, entry]))

export function getTriangularPyramidFormulaNarration(id: string) {
  return byId.get(id as TriangularPyramidFormulaNarrationId) ?? null
}
