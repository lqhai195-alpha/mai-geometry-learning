import { lessonFormulaAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const CYLINDER_FORMULA_NARRATION_REVISION = 4
export type CylinderFormulaNarrationId = 'lateral-area' | 'volume'

const speech: Record<CylinderFormulaNarrationId, string> = {
  'lateral-area': 'Diện tích xung quanh của hình trụ bằng chu vi đáy nhân với chiều cao. Công thức là S xung quanh bằng hai nhân pi nhân R nhân h; với R là bán kính đáy và h là chiều cao hình trụ.',
  volume: 'Thể tích của hình trụ bằng diện tích đáy nhân với chiều cao. Công thức là vê bằng pi nhân R bình phương nhân h; với R là bán kính đáy và h là chiều cao hình trụ.',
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
