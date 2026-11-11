import { lessonFormulaAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const CONE_FORMULA_NARRATION_REVISION = 4
export type ConeFormulaNarrationId = 'lateral-area' | 'volume'

const speech: Record<ConeFormulaNarrationId, string> = {
  'lateral-area': 'Diện tích xung quanh của hình nón bằng pi nhân bán kính đáy nhân với đường sinh. Công thức là S xung quanh bằng pi nhân R nhân l; với R là bán kính đáy và l là độ dài đường sinh.',
  volume: 'Thể tích của hình nón bằng một phần ba diện tích đáy nhân với chiều cao. Công thức là vê bằng một phần ba nhân pi nhân R bình phương nhân h; với R là bán kính đáy và h là chiều cao hình nón.',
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
