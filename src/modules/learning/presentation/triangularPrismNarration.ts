import type { GeometryModel } from '@/types/geo-ai'
import { lessonNarrationAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const TRIANGULAR_PRISM_NARRATION_REVISION = 2
export type TriangularPrismNarrationTargetType = 'vertex' | 'edge' | 'face'

export interface TriangularPrismNarrationEntry {
  id: string
  type: TriangularPrismNarrationTargetType
  displayLabel: string
  displayText: string
  speechText: string
  audioSrc: string
}

function narration(type: TriangularPrismNarrationTargetType, id: string, label: string, displayText: string, speechText: string): TriangularPrismNarrationEntry {
  return {
    id,
    type,
    displayLabel: label,
    displayText,
    speechText,
    audioSrc: lessonNarrationAudioSrc('triangular_prism', type, id, TRIANGULAR_PRISM_NARRATION_REVISION),
  }
}

function speechLabel(id: string): string {
  return (id.match(/[ABC]1?/g) ?? [id])
    .map((token) => token.endsWith('1') ? `${token[0]} phẩy` : token)
    .join(' ')
}

const entries: TriangularPrismNarrationEntry[] = [
  ...(['A', 'B', 'C', 'A1', 'B1', 'C1'] as const).map((id) => {
    const label = id.replace(/1$/, '′')
    return narration('vertex', id, label, `Đây là đỉnh ${label} của lăng trụ đứng tam giác.`, `Đây là đỉnh ${speechLabel(id)} của lăng trụ đứng tam giác.`)
  }),
  ...(['AB', 'BC', 'AC', 'A1B1', 'B1C1', 'A1C1', 'AA1', 'BB1', 'CC1'] as const).map((id) => {
    const label = id.replace(/([ABC])1/g, '$1′')
    const isLateral = id.length === 3 && id.endsWith('1')
    const text = isLateral
      ? `Đây là cạnh bên ${label}. Các cạnh bên song song, bằng nhau và vuông góc với hai mặt đáy.`
      : `Đây là cạnh đáy ${label} của một trong hai tam giác đáy.`
    const speechText = isLateral
      ? `Đây là cạnh bên ${speechLabel(id)}. Các cạnh bên song song, bằng nhau và vuông góc với hai mặt đáy.`
      : `Đây là cạnh đáy ${speechLabel(id)} của một trong hai tam giác đáy.`
    return narration('edge', id, label, text, speechText)
  }),
  narration('face', 'ABC', 'ABC', 'Đây là mặt đáy ABC, một tam giác.', 'Đây là mặt đáy A B C, một tam giác.'),
  narration('face', 'A1B1C1', 'A′B′C′', 'Đây là mặt đáy A′B′C′, bằng và song song với mặt ABC.', 'Đây là mặt đáy A phẩy B phẩy C phẩy, bằng và song song với mặt A B C.'),
  narration('face', 'ABB1A1', 'ABB′A′', 'Đây là mặt bên ABB′A′, một hình chữ nhật.', 'Đây là mặt bên A B B phẩy A phẩy, một hình chữ nhật.'),
  narration('face', 'BCC1B1', 'BCC′B′', 'Đây là mặt bên BCC′B′, một hình chữ nhật.', 'Đây là mặt bên B C C phẩy B phẩy, một hình chữ nhật.'),
  narration('face', 'ACC1A1', 'ACC′A′', 'Đây là mặt bên ACC′A′, một hình chữ nhật.', 'Đây là mặt bên A C C phẩy A phẩy, một hình chữ nhật.'),
]

const byTarget = new Map(entries.map((entry) => [`${entry.type}:${entry.id}`, entry] as const))

export function getTriangularPrismNarration(id: string, type: TriangularPrismNarrationTargetType): TriangularPrismNarrationEntry | null {
  return byTarget.get(`${type}:${id}`) ?? null
}

export function displayTriangularPrismLabel(id: string): string {
  return id.replace(/([ABC])1/g, '$1′')
}

export function missingTriangularPrismNarrations(model: GeometryModel): string[] {
  const targets = [
    ...Object.values(model.vertices).filter((vertex) => vertex.label).map((vertex) => ({ id: vertex.id, type: 'vertex' as const })),
    ...model.edges.map((edge) => ({ id: edge.id, type: 'edge' as const })),
    ...model.faces.map((face) => ({ id: face.id, type: 'face' as const })),
  ]
  return targets.filter((target) => !getTriangularPrismNarration(target.id, target.type)).map((target) => `${target.type}:${target.id}`)
}
