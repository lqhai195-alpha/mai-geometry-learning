import { lessonFormulaAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const TRIANGULAR_PYRAMID_FORMULA_NARRATION_REVISION = 2
export type TriangularPyramidFormulaNarrationId = 'lateral-area' | 'volume'

const speech: Record<TriangularPyramidFormulaNarrationId, string> = {
  'lateral-area': 'Diện tích xung quanh của hình chóp tam giác đều bằng nửa chu vi đáy nhân trung đoạn. Công thức là S xung quanh bằng p nhân d. Trong đó p là nửa chu vi đáy, d là trung đoạn.',
  volume: 'Thể tích của hình chóp tam giác đều bằng một phần ba diện tích đáy nhân chiều cao. Công thức là V bằng một phần ba S đáy nhân h. Trong đó h là đường cao S O.',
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
