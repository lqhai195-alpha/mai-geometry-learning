import { lessonFormulaAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const SQUARE_PYRAMID_FORMULA_NARRATION_REVISION = 4
export type SquarePyramidFormulaNarrationId = 'lateral-area' | 'volume'

const speech: Record<SquarePyramidFormulaNarrationId, string> = {
  'lateral-area': 'Diện tích xung quanh của hình chóp tứ giác đều bằng nửa chu vi đáy nhân với trung đoạn. Công thức là S xung quanh bằng p nhân d; với p là nửa chu vi hình vuông đáy và d là độ dài trung đoạn.',
  volume: 'Thể tích của hình chóp tứ giác đều bằng một phần ba diện tích đáy nhân với chiều cao. Công thức là vê bằng một phần ba nhân S đáy nhân h; với S đáy là diện tích hình vuông đáy và h là chiều cao hình chóp.',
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
