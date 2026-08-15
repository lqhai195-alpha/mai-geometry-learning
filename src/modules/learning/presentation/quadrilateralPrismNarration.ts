import type { GeometryModel } from '@/types/geo-ai'
import { lessonNarrationAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const QUADRILATERAL_PRISM_NARRATION_REVISION = 2
export type QuadrilateralPrismNarrationTargetType = 'vertex' | 'edge' | 'face'

export interface QuadrilateralPrismNarrationEntry {
  id: string
  type: QuadrilateralPrismNarrationTargetType
  displayLabel: string
  displayText: string
  speechText: string
  audioSrc: string
}

function displayLabel(id: string): string {
  return id.replace(/([ABCD])1/g, '$1′')
}

function speechLabel(id: string): string {
  return (id.match(/[ABCD]1?/g) ?? [id])
    .map((token) => token.endsWith('1') ? `${token[0]} phẩy` : token)
    .join(' ')
}

function narration(
  type: QuadrilateralPrismNarrationTargetType,
  id: string,
  displayText: string,
  speechText: string,
): QuadrilateralPrismNarrationEntry {
  return {
    id,
    type,
    displayLabel: displayLabel(id),
    displayText,
    speechText,
    audioSrc: lessonNarrationAudioSrc('quadrilateral_prism', type, id, QUADRILATERAL_PRISM_NARRATION_REVISION),
  }
}

export const QUADRILATERAL_PRISM_NARRATIONS: readonly QuadrilateralPrismNarrationEntry[] = [
  ...(['A', 'B', 'C', 'D', 'A1', 'B1', 'C1', 'D1'] as const).map((id) => narration(
    'vertex',
    id,
    `Đây là đỉnh ${displayLabel(id)} của lăng trụ đứng tứ giác.`,
    `Đây là đỉnh ${speechLabel(id)} của lăng trụ đứng tứ giác.`,
  )),
  ...(['AB', 'BC', 'CD', 'DA', 'A1B1', 'B1C1', 'C1D1', 'D1A1'] as const).map((id) => narration(
    'edge',
    id,
    `Đây là cạnh đáy ${displayLabel(id)}. Cạnh tương ứng ở đáy còn lại song song và bằng cạnh này.`,
    `Đây là cạnh đáy ${speechLabel(id)}. Cạnh tương ứng ở đáy còn lại song song và bằng cạnh này.`,
  )),
  ...(['AA1', 'BB1', 'CC1', 'DD1'] as const).map((id) => narration(
    'edge',
    id,
    `Đây là cạnh bên ${displayLabel(id)}. Bốn cạnh bên song song, bằng nhau và vuông góc với hai mặt đáy.`,
    `Đây là cạnh bên ${speechLabel(id)}. Bốn cạnh bên song song, bằng nhau và vuông góc với hai mặt đáy.`,
  )),
  narration('face', 'ABCD', 'Đây là mặt đáy ABCD, một tứ giác lồi.', 'Đây là mặt đáy A B C D, một tứ giác lồi.'),
  narration('face', 'A1B1C1D1', 'Đây là mặt đáy A′B′C′D′, bằng và song song với mặt ABCD.', 'Đây là mặt đáy A phẩy B phẩy C phẩy D phẩy, bằng và song song với mặt A B C D.'),
  narration('face', 'ABB1A1', 'Đây là mặt bên ABB′A′, một hình chữ nhật.', 'Đây là mặt bên A B B phẩy A phẩy, một hình chữ nhật.'),
  narration('face', 'BCC1B1', 'Đây là mặt bên BCC′B′, một hình chữ nhật.', 'Đây là mặt bên B C C phẩy B phẩy, một hình chữ nhật.'),
  narration('face', 'CDD1C1', 'Đây là mặt bên CDD′C′, một hình chữ nhật.', 'Đây là mặt bên C D D phẩy C phẩy, một hình chữ nhật.'),
  narration('face', 'DAA1D1', 'Đây là mặt bên DAA′D′, một hình chữ nhật.', 'Đây là mặt bên D A A phẩy D phẩy, một hình chữ nhật.'),
]

const byTarget = new Map(QUADRILATERAL_PRISM_NARRATIONS.map((entry) => [`${entry.type}:${entry.id}`, entry] as const))

export function getQuadrilateralPrismNarration(id: string, type: QuadrilateralPrismNarrationTargetType): QuadrilateralPrismNarrationEntry | null {
  return byTarget.get(`${type}:${id}`) ?? null
}

export function displayQuadrilateralPrismLabel(id: string): string {
  return displayLabel(id)
}

export function missingQuadrilateralPrismNarrations(model: GeometryModel): string[] {
  const targets = [
    ...Object.values(model.vertices).filter((vertex) => vertex.label).map((vertex) => ({ id: vertex.id, type: 'vertex' as const })),
    ...model.edges.map((edge) => ({ id: edge.id, type: 'edge' as const })),
    ...model.faces.map((face) => ({ id: face.id, type: 'face' as const })),
  ]
  return targets.filter((target) => !getQuadrilateralPrismNarration(target.id, target.type)).map((target) => `${target.type}:${target.id}`)
}
