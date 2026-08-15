import { lessonFormulaAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const CUBE_FORMULA_NARRATION_REVISION = 2

export type CubeFormulaNarrationId = 'lateral-area' | 'volume' | 'face-area' | 'total-area'

export interface CubeFormulaNarrationEntry {
  id: CubeFormulaNarrationId
  speechText: string
  audioSrc: string
}

const formulaSpeech: Record<CubeFormulaNarrationId, string> = {
  'lateral-area': 'Diện tích xung quanh của hình lập phương bằng bốn nhân a bình phương. Vì hình lập phương có bốn mặt bên, mỗi mặt có diện tích bằng a bình phương.',
  volume: 'Thể tích của hình lập phương bằng a mũ ba. Nghĩa là lấy độ dài cạnh a nhân với a, rồi nhân tiếp với a.',
  'face-area': 'Diện tích một mặt của hình lập phương bằng a bình phương, vì mỗi mặt là một hình vuông cạnh a.',
  'total-area': 'Diện tích toàn phần của hình lập phương bằng sáu nhân a bình phương, vì hình lập phương có sáu mặt vuông bằng nhau.',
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
