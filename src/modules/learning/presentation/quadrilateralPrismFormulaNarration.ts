import { lessonFormulaAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const QUADRILATERAL_PRISM_FORMULA_NARRATION_REVISION = 4
export type QuadrilateralPrismFormulaNarrationId = 'lateral-area' | 'total-area' | 'volume'

const speech: Record<QuadrilateralPrismFormulaNarrationId, string> = {
  'lateral-area': 'Diện tích xung quanh của lăng trụ đứng tứ giác bằng chu vi đáy nhân với chiều cao lăng trụ. Công thức là S xung quanh bằng C đáy nhân h; với C đáy là chu vi tứ giác đáy và h là chiều cao lăng trụ.',
  'total-area': 'Diện tích toàn phần của lăng trụ đứng tứ giác bằng diện tích xung quanh cộng với hai lần diện tích một đáy. Công thức là S toàn phần bằng S xung quanh cộng hai nhân S đáy; với S đáy là diện tích một tứ giác đáy.',
  volume: 'Thể tích của lăng trụ đứng tứ giác bằng diện tích một đáy nhân với chiều cao lăng trụ. Công thức là vê bằng S đáy nhân h; với S đáy là diện tích tứ giác đáy và h là chiều cao lăng trụ.',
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
