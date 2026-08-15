import { lessonFormulaAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const TRIANGULAR_PRISM_FORMULA_NARRATION_REVISION = 2
export type TriangularPrismFormulaNarrationId = 'lateral-area' | 'total-area' | 'volume'

const speech: Record<TriangularPrismFormulaNarrationId, string> = {
  'lateral-area': 'Diện tích xung quanh của lăng trụ đứng tam giác bằng chu vi đáy nhân chiều cao lăng trụ. Công thức là S xung quanh bằng C đáy nhân h.',
  'total-area': 'Diện tích toàn phần bằng diện tích xung quanh cộng hai lần diện tích đáy. Công thức là S toàn phần bằng S xung quanh cộng hai S đáy.',
  volume: 'Thể tích của lăng trụ đứng bằng diện tích đáy nhân chiều cao lăng trụ. Công thức là V bằng S đáy nhân h.',
}

export const TRIANGULAR_PRISM_FORMULA_NARRATIONS = (Object.entries(speech) as Array<[TriangularPrismFormulaNarrationId, string]>).map(([id, speechText]) => ({
  id,
  speechText,
  audioSrc: lessonFormulaAudioSrc('triangular_prism', id, TRIANGULAR_PRISM_FORMULA_NARRATION_REVISION),
}))

const byId = new Map(TRIANGULAR_PRISM_FORMULA_NARRATIONS.map((entry) => [entry.id, entry]))
export function getTriangularPrismFormulaNarration(id: string) {
  return byId.get(id as TriangularPrismFormulaNarrationId) ?? byId.get('volume')!
}
