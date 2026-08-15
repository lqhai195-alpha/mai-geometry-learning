import { lessonFormulaAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const CONE_FORMULA_NARRATION_REVISION = 2
export type ConeFormulaNarrationId = 'lateral-area' | 'volume'

const speech: Record<ConeFormulaNarrationId, string> = {
  'lateral-area': 'Diện tích xung quanh của hình nón bằng pi nhân bán kính đáy R nhân đường sinh l. Công thức là S xung quanh bằng pi R nhân l.',
  volume: 'Thể tích của hình nón bằng một phần ba diện tích đáy nhân chiều cao. Công thức là V bằng một phần ba pi R bình phương nhân h.',
}

export const CONE_FORMULA_NARRATIONS = (Object.entries(speech) as Array<[ConeFormulaNarrationId, string]>).map(([id, speechText]) => ({
  id,
  speechText,
  audioSrc: lessonFormulaAudioSrc('cone', id, CONE_FORMULA_NARRATION_REVISION),
}))

const byId = new Map(CONE_FORMULA_NARRATIONS.map((entry) => [entry.id, entry]))

export function getConeFormulaNarration(id: string) {
  return byId.get(id as ConeFormulaNarrationId) ?? null
}
