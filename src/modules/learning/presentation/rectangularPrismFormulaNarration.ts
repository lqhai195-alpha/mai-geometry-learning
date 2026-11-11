import { lessonFormulaAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const RECTANGULAR_PRISM_FORMULA_NARRATION_REVISION = 4
export type RectangularPrismFormulaNarrationId = 'lateral-area' | 'volume'

const speech: Record<RectangularPrismFormulaNarrationId, string> = {
  'lateral-area': 'Diện tích xung quanh của hình hộp chữ nhật bằng hai lần tổng của chiều dài và chiều rộng, nhân với chiều cao. Công thức là S xung quanh bằng hai nhân mở ngoặc a cộng b đóng ngoặc, nhân với c; với a là chiều dài, b là chiều rộng và c là chiều cao.',
  volume: 'Thể tích của hình hộp chữ nhật bằng chiều dài nhân chiều rộng nhân chiều cao. Công thức là vê bằng a nhân b nhân c; với a là chiều dài, b là chiều rộng và c là chiều cao.',
}

export const RECTANGULAR_PRISM_FORMULA_NARRATIONS = (Object.entries(speech) as Array<[RectangularPrismFormulaNarrationId, string]>).map(([id, speechText]) => ({
  id,
  speechText,
  audioSrc: lessonFormulaAudioSrc('rectangular_prism', id, RECTANGULAR_PRISM_FORMULA_NARRATION_REVISION),
}))

const byId = new Map(RECTANGULAR_PRISM_FORMULA_NARRATIONS.map((entry) => [entry.id, entry]))

export function getRectangularPrismFormulaNarration(id: string) {
  return byId.get(id as RectangularPrismFormulaNarrationId) ?? byId.get('volume')!
}
