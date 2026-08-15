import { lessonFormulaAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const CYLINDER_FORMULA_NARRATION_REVISION = 2
export type CylinderFormulaNarrationId = 'lateral-area' | 'volume'

const speech: Record<CylinderFormulaNarrationId, string> = {
  'lateral-area': 'Diện tích xung quanh của hình trụ bằng chu vi đáy nhân chiều cao. Công thức là S xung quanh bằng hai pi R nhân h. Trong đó R là bán kính đáy và h là chiều cao.',
  volume: 'Thể tích của hình trụ bằng diện tích đáy nhân chiều cao. Công thức là V bằng pi R bình phương nhân h. Trong đó R là bán kính đáy và h là chiều cao.',
}

export const CYLINDER_FORMULA_NARRATIONS = (Object.entries(speech) as Array<[CylinderFormulaNarrationId, string]>).map(([id, speechText]) => ({
  id,
  speechText,
  audioSrc: lessonFormulaAudioSrc('cylinder', id, CYLINDER_FORMULA_NARRATION_REVISION),
}))

const byId = new Map(CYLINDER_FORMULA_NARRATIONS.map((entry) => [entry.id, entry]))

export function getCylinderFormulaNarration(id: string) {
  return byId.get(id as CylinderFormulaNarrationId) ?? null
}
