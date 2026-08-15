import { lessonFormulaAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const QUADRILATERAL_PRISM_FORMULA_NARRATION_REVISION = 2
export type QuadrilateralPrismFormulaNarrationId = 'lateral-area' | 'total-area' | 'volume'

const speech: Record<QuadrilateralPrismFormulaNarrationId, string> = {
  'lateral-area': 'Diện tích xung quanh của lăng trụ đứng tứ giác bằng chu vi đáy nhân chiều cao lăng trụ. Công thức là S xung quanh bằng C đáy nhân h.',
  'total-area': 'Diện tích toàn phần bằng diện tích xung quanh cộng hai lần diện tích đáy. Công thức là S toàn phần bằng S xung quanh cộng hai S đáy.',
  volume: 'Thể tích của lăng trụ đứng tứ giác bằng diện tích đáy nhân chiều cao lăng trụ. Công thức là V bằng S đáy nhân h.',
}

export const QUADRILATERAL_PRISM_FORMULA_NARRATIONS = (Object.entries(speech) as Array<[QuadrilateralPrismFormulaNarrationId, string]>).map(([id, speechText]) => ({
  id,
  speechText,
  audioSrc: lessonFormulaAudioSrc('quadrilateral_prism', id, QUADRILATERAL_PRISM_FORMULA_NARRATION_REVISION),
}))

const byId = new Map(QUADRILATERAL_PRISM_FORMULA_NARRATIONS.map((entry) => [entry.id, entry]))

export function getQuadrilateralPrismFormulaNarration(id: string) {
  return byId.get(id as QuadrilateralPrismFormulaNarrationId) ?? null
}
