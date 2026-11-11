import { lessonFormulaAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const TRIANGULAR_PRISM_FORMULA_NARRATION_REVISION = 4
export type TriangularPrismFormulaNarrationId = 'lateral-area' | 'total-area' | 'volume'

const speech: Record<TriangularPrismFormulaNarrationId, string> = {
  'lateral-area': 'Diện tích xung quanh của lăng trụ đứng tam giác bằng chu vi đáy nhân với chiều cao lăng trụ. Công thức là S xung quanh bằng C đáy nhân h; với C đáy là chu vi tam giác đáy và h là chiều cao lăng trụ.',
  'total-area': 'Diện tích toàn phần của lăng trụ đứng tam giác bằng diện tích xung quanh cộng với hai lần diện tích một đáy. Công thức là S toàn phần bằng S xung quanh cộng hai nhân S đáy; với S đáy là diện tích một tam giác đáy.',
  volume: 'Thể tích của lăng trụ đứng tam giác bằng diện tích một đáy nhân với chiều cao lăng trụ. Công thức là vê bằng S đáy nhân h; với S đáy là diện tích tam giác đáy và h là chiều cao lăng trụ.',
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
