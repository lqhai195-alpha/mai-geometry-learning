import type { GeometryModel } from '@/types/geo-ai'
import { lessonNarrationAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const TRIANGULAR_PYRAMID_NARRATION_REVISION = 2
const H_NARRATION_REVISION = 3
export type TriangularPyramidNarrationTargetType = 'vertex' | 'edge' | 'face'

export interface TriangularPyramidNarrationEntry {
  id: string
  type: TriangularPyramidNarrationTargetType
  displayLabel: string
  displayText: string
  speechText: string
  audioSrc: string
}

function speechLabel(id: string): string {
  return (id.match(/[A-Z]/g) ?? [id]).join(' ')
}

function narration(
  type: TriangularPyramidNarrationTargetType,
  id: string,
  displayText: string,
  speechText: string,
  audioRevision = TRIANGULAR_PYRAMID_NARRATION_REVISION,
): TriangularPyramidNarrationEntry {
  return {
    id,
    type,
    displayLabel: id,
    displayText,
    speechText,
    audioSrc: lessonNarrationAudioSrc('triangular_pyramid', type, id, audioRevision),
  }
}

export const TRIANGULAR_PYRAMID_NARRATIONS: readonly TriangularPyramidNarrationEntry[] = [
  narration('vertex', 'S', 'Đây là đỉnh chóp S, điểm chung của ba mặt bên.', 'Đây là đỉnh chóp S, điểm chung của ba mặt bên.'),
  ...(['A', 'B', 'C'] as const).map((id) => narration('vertex', id, `Đây là đỉnh đáy ${id} của tam giác đều ABC.`, `Đây là đỉnh đáy ${id} của tam giác đều A B C.`)),
  narration('vertex', 'O', 'O là chân đường cao SO, đồng thời là điểm cách đều ba đỉnh A, B, C của đáy.', 'O là chân đường cao S O, đồng thời là điểm cách đều ba đỉnh A, B, C của đáy.'),
  narration('vertex', 'H', 'H là trung điểm của cạnh AB; đoạn SH là trung đoạn của mặt bên SAB.', 'H là trung điểm của cạnh A B; đoạn S H là trung đoạn của mặt bên tạo bởi ba đỉnh S, A và B của hình chóp.', H_NARRATION_REVISION),
  ...(['AB', 'BC', 'AC'] as const).map((id) => narration('edge', id, `Đây là cạnh đáy ${id} của tam giác đều ABC.`, `Đây là cạnh đáy ${speechLabel(id)} của tam giác đều A B C.`)),
  ...(['SA', 'SB', 'SC'] as const).map((id) => narration('edge', id, `Đây là cạnh bên ${id}, nối đỉnh chóp S với một đỉnh đáy.`, `Đây là cạnh bên ${speechLabel(id)}, nối đỉnh chóp S với một đỉnh đáy.`)),
  narration('edge', 'SO', 'SO là đường cao h của hình chóp, vuông góc với mặt phẳng đáy ABC tại O.', 'S O là đường cao h của hình chóp, vuông góc với mặt phẳng đáy A B C tại O.'),
  narration('edge', 'SH', 'SH là trung đoạn d của mặt bên SAB, vuông góc với cạnh đáy AB tại H.', 'S H là trung đoạn d của mặt bên S A B, vuông góc với cạnh đáy A B tại H.'),
  narration('face', 'ABC', 'ABC là mặt đáy, một tam giác đều.', 'A B C là mặt đáy, một tam giác đều.'),
  ...(['SAB', 'SBC', 'SAC'] as const).map((id) => narration('face', id, `Đây là mặt bên ${id}, một tam giác cân.`, `Đây là mặt bên ${speechLabel(id)}, một tam giác cân.`)),
]

const byTarget = new Map(TRIANGULAR_PYRAMID_NARRATIONS.map((entry) => [`${entry.type}:${entry.id}`, entry] as const))

export function getTriangularPyramidNarration(id: string, type: TriangularPyramidNarrationTargetType): TriangularPyramidNarrationEntry | null {
  return byTarget.get(`${type}:${id}`) ?? null
}

export function displayTriangularPyramidLabel(id: string): string {
  return id
}

export function missingTriangularPyramidNarrations(model: GeometryModel): string[] {
  const structuralVertexIds = new Set(model.faces.flatMap((face) => face.vertices))
  const targets = [
    ...Object.values(model.vertices).filter((vertex) => vertex.label && structuralVertexIds.has(vertex.id)).map((vertex) => ({ id: vertex.id, type: 'vertex' as const })),
    ...model.specialPoints.map((point) => ({ id: point.id, type: 'vertex' as const })),
    ...model.edges.map((edge) => ({ id: edge.id, type: 'edge' as const })),
    ...model.faces.map((face) => ({ id: face.id, type: 'face' as const })),
  ]
  return targets.filter((target) => !getTriangularPyramidNarration(target.id, target.type)).map((target) => `${target.type}:${target.id}`)
}
