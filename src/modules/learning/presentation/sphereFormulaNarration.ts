import { lessonFormulaAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const SPHERE_FORMULA_NARRATION_REVISION = 2
export type SphereFormulaNarrationId = 'surface-area' | 'volume'

const speech: Record<SphereFormulaNarrationId, string> = {
  'surface-area': 'Diện tích mặt cầu bằng bốn pi nhân bán kính R bình phương. Công thức là S bằng bốn pi R bình phương.',
  volume: 'Thể tích hình cầu bằng bốn phần ba pi nhân bán kính R lập phương. Công thức là V bằng bốn phần ba pi R lập phương.',
}

export const SPHERE_FORMULA_NARRATIONS = (Object.entries(speech) as Array<[SphereFormulaNarrationId, string]>).map(([id, speechText]) => ({
  id,
  speechText,
  audioSrc: lessonFormulaAudioSrc('sphere', id, SPHERE_FORMULA_NARRATION_REVISION),
}))

const byId = new Map(SPHERE_FORMULA_NARRATIONS.map((entry) => [entry.id, entry]))

export function getSphereFormulaNarration(id: string) {
  return byId.get(id as SphereFormulaNarrationId) ?? null
}
