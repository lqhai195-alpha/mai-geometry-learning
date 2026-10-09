import type { GeometryModel } from '@/types/geo-ai'
import { lessonNarrationAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const RECTANGULAR_PRISM_NARRATION_REVISION = 2
export type RectangularPrismNarrationTargetType = 'vertex' | 'edge' | 'face'

export interface RectangularPrismNarrationEntry {
  id: string
  type: RectangularPrismNarrationTargetType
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
  type: RectangularPrismNarrationTargetType,
  id: string,
  displayText: string,
  speechText: string,
  audioSrc = lessonNarrationAudioSrc('rectangular_prism', type, id, RECTANGULAR_PRISM_NARRATION_REVISION),
): RectangularPrismNarrationEntry {
  return {
    id,
    type,
    displayLabel: displayLabel(id),
    displayText,
    speechText,
    audioSrc,
  }
}

const entries: RectangularPrismNarrationEntry[] = [
  ...(['A', 'B', 'C', 'D', 'A1', 'B1', 'C1', 'D1'] as const).map((id) => narration(
    'vertex',
    id,
    `Đây là đỉnh ${displayLabel(id)} của hình hộp chữ nhật.`,
    `Đây là đỉnh ${speechLabel(id)} của hình hộp chữ nhật.`,
  )),
  ...(['AB', 'CD', 'A1B1', 'C1D1'] as const).map((id) => narration(
    'edge',
    id,
    `Đây là cạnh ${displayLabel(id)}, một cạnh biểu diễn chiều dài a của hình hộp chữ nhật.`,
    `Đây là cạnh ${speechLabel(id)}, một cạnh biểu diễn chiều dài a của hình hộp chữ nhật.`,
  )),
  ...(['BC', 'DA', 'B1C1', 'D1A1'] as const).map((id) => narration(
    'edge',
    id,
    `Đây là cạnh ${displayLabel(id)}, một cạnh biểu diễn chiều rộng b của hình hộp chữ nhật.`,
    `Đây là cạnh ${speechLabel(id)}, một cạnh biểu diễn chiều rộng b của hình hộp chữ nhật.`,
  )),
  ...(['AA1', 'BB1', 'CC1', 'DD1'] as const).map((id) => narration(
    'edge',
    id,
    `Đây là cạnh bên ${displayLabel(id)}, biểu diễn chiều cao c của hình hộp chữ nhật.`,
    `Đây là cạnh bên ${speechLabel(id)}, biểu diễn chiều cao c của hình hộp chữ nhật.`,
  )),
  ...(['AC1', 'BD1', 'CA1', 'DB1'] as const).map((id) => narration(
    'edge',
    id,
    `Đây là đường chéo ${displayLabel(id)}, nối hai đỉnh đối diện và đi qua bên trong hình hộp chữ nhật.`,
    `Đây là đường chéo ${speechLabel(id)}, nối hai đỉnh đối diện và đi qua bên trong hình hộp chữ nhật.`,
    `/audio/rectangular_prism/system-voice/edge-${id.toLowerCase()}.mp3`,
  )),
  narration('face', 'ABCD', 'Đây là mặt đáy ABCD, một hình chữ nhật có diện tích ab.', 'Đây là mặt đáy A B C D, một hình chữ nhật có diện tích a nhân b.'),
  narration('face', 'A1B1C1D1', 'Đây là mặt đáy A′B′C′D′, bằng và song song với mặt ABCD.', 'Đây là mặt đáy A phẩy B phẩy C phẩy D phẩy, bằng và song song với mặt A B C D.'),
  narration('face', 'ABB1A1', 'Đây là mặt bên ABB′A′, một hình chữ nhật có kích thước a × c.', 'Đây là mặt bên A B B phẩy A phẩy, một hình chữ nhật có kích thước a nhân c.'),
  narration('face', 'BCC1B1', 'Đây là mặt bên BCC′B′, một hình chữ nhật có kích thước b × c.', 'Đây là mặt bên B C C phẩy B phẩy, một hình chữ nhật có kích thước b nhân c.'),
  narration('face', 'CDD1C1', 'Đây là mặt bên CDD′C′, một hình chữ nhật có kích thước a × c.', 'Đây là mặt bên C D D phẩy C phẩy, một hình chữ nhật có kích thước a nhân c.'),
  narration('face', 'DAA1D1', 'Đây là mặt bên DAA′D′, một hình chữ nhật có kích thước b × c.', 'Đây là mặt bên D A A phẩy D phẩy, một hình chữ nhật có kích thước b nhân c.'),
]

const byTarget = new Map(entries.map((entry) => [`${entry.type}:${entry.id}`, entry] as const))

export function getRectangularPrismNarration(id: string, type: RectangularPrismNarrationTargetType): RectangularPrismNarrationEntry | null {
  return byTarget.get(`${type}:${id}`) ?? null
}

export function displayRectangularPrismLabel(id: string): string {
  return displayLabel(id)
}

export function missingRectangularPrismNarrations(model: GeometryModel): string[] {
  const targets = [
    ...Object.values(model.vertices).filter((vertex) => vertex.label).map((vertex) => ({ id: vertex.id, type: 'vertex' as const })),
    ...model.edges.map((edge) => ({ id: edge.id, type: 'edge' as const })),
    ...model.faces.map((face) => ({ id: face.id, type: 'face' as const })),
  ]
  return targets.filter((target) => !getRectangularPrismNarration(target.id, target.type)).map((target) => `${target.type}:${target.id}`)
}
