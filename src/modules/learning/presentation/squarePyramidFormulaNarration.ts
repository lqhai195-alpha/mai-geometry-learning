import { lessonFormulaAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const SQUARE_PYRAMID_FORMULA_NARRATION_REVISION = 2
export type SquarePyramidFormulaNarrationId = 'lateral-area' | 'volume'

const speech: Record<SquarePyramidFormulaNarrationId, string> = {
  'lateral-area': 'Diện tích xung quanh của hình chóp tứ giác đều bằng nửa chu vi đáy nhân trung đoạn. Công thức là S xung quanh bằng p nhân d. Trong đó p là nửa chu vi hình vuông đáy, d là trung đoạn S H.',
  volume: 'Thể tích của hình chóp tứ giác đều bằng một phần ba diện tích đáy nhân chiều cao. Công thức là V bằng một phần ba S đáy nhân h. Trong đó h là đường cao S O.',
}

export const SQUARE_PYRAMID_FORMULA_NARRATIONS = (Object.entries(speech) as Array<[SquarePyramidFormulaNarrationId, string]>).map(([id, speechText]) => ({
  id,
  speechText,
  audioSrc: lessonFormulaAudioSrc('square_pyramid', id, SQUARE_PYRAMID_FORMULA_NARRATION_REVISION),
}))

const byId = new Map(SQUARE_PYRAMID_FORMULA_NARRATIONS.map((entry) => [entry.id, entry]))

export function getSquarePyramidFormulaNarration(id: string) {
  return byId.get(id as SquarePyramidFormulaNarrationId) ?? null
}
