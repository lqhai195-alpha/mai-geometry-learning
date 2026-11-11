import { lessonFormulaAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const CUBE_FORMULA_NARRATION_REVISION = 4

export type CubeFormulaNarrationId = 'lateral-area' | 'volume' | 'face-area' | 'total-area'

export interface CubeFormulaNarrationEntry {
  id: CubeFormulaNarrationId
  speechText: string
  audioSrc: string
}

const formulaSpeech: Record<CubeFormulaNarrationId, string> = {
  'lateral-area': 'Diện tích xung quanh của hình lập phương bằng bốn lần diện tích một mặt. Công thức là S xung quanh bằng bốn nhân a bình phương; với a là độ dài cạnh hình lập phương.',
  volume: 'Thể tích của hình lập phương bằng độ dài cạnh nhân với chính nó ba lần. Công thức là vê bằng a mũ ba, tức là a nhân a nhân a; với a là độ dài cạnh hình lập phương.',
  'face-area': 'Diện tích một mặt của hình lập phương bằng cạnh nhân cạnh. Công thức là S một mặt bằng a bình phương; với a là độ dài cạnh hình lập phương.',
  'total-area': 'Diện tích toàn phần của hình lập phương bằng sáu lần diện tích một mặt. Công thức là S toàn phần bằng sáu nhân a bình phương; với a là độ dài cạnh hình lập phương.',
}

export const CUBE_FORMULA_NARRATIONS = (Object.entries(formulaSpeech) as Array<[CubeFormulaNarrationId, string]>).map(([id, speechText]) => ({
  id,
  speechText,
  audioSrc: lessonFormulaAudioSrc('cube', id, CUBE_FORMULA_NARRATION_REVISION),
}))

const formulaNarrationById = new Map(CUBE_FORMULA_NARRATIONS.map((entry) => [entry.id, entry]))

export function getCubeFormulaNarration(id: string): CubeFormulaNarrationEntry {
  return formulaNarrationById.get(id as CubeFormulaNarrationId) ?? formulaNarrationById.get('lateral-area')!
}
