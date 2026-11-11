import { lessonFormulaAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const SPHERE_FORMULA_NARRATION_REVISION = 4
export type SphereFormulaNarrationId = 'surface-area' | 'volume'

const speech: Record<SphereFormulaNarrationId, string> = {
  'surface-area': 'Diện tích mặt cầu bằng bốn lần pi nhân với bình phương bán kính. Công thức là S bằng bốn nhân pi nhân R bình phương; với R là bán kính mặt cầu.',
  volume: 'Thể tích hình cầu bằng bốn phần ba nhân pi nhân với lập phương bán kính. Công thức là vê bằng bốn phần ba nhân pi nhân R lập phương; với R là bán kính hình cầu.',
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
