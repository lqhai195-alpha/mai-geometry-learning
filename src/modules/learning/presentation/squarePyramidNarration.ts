import type { GeometryModel } from '@/types/geo-ai'
import { lessonNarrationAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const SQUARE_PYRAMID_NARRATION_REVISION = 2
export type SquarePyramidNarrationTargetType = 'vertex' | 'edge' | 'face'

export interface SquarePyramidNarrationEntry {
  id: string
  type: SquarePyramidNarrationTargetType
  displayLabel: string
  displayText: string
  speechText: string
  audioSrc: string
}

function speechLabel(id: string): string {
  return (id.match(/[A-Z]/g) ?? [id]).join(' ')
}

function narration(
  type: SquarePyramidNarrationTargetType,
  id: string,
  displayText: string,
  speechText: string,
): SquarePyramidNarrationEntry {
  return {
    id,
    type,
    displayLabel: id,
    displayText,
    speechText,
    audioSrc: lessonNarrationAudioSrc('square_pyramid', type, id, SQUARE_PYRAMID_NARRATION_REVISION),
  }
}

export const SQUARE_PYRAMID_NARRATIONS: readonly SquarePyramidNarrationEntry[] = [
  narration('vertex', 'S', 'Đây là đỉnh chóp S, điểm chung của bốn mặt bên.', 'Đây là đỉnh chóp S, điểm chung của bốn mặt bên.'),
  ...(['A', 'B', 'C', 'D'] as const).map((id) => narration('vertex', id, `Đây là đỉnh đáy ${id} của hình vuông ABCD.`, `Đây là đỉnh đáy ${id} của hình vuông A B C D.`)),
  narration('vertex', 'O', 'O là giao điểm hai đường chéo AC và BD, đồng thời là chân đường cao SO.', 'O là giao điểm hai đường chéo A C và B D, đồng thời là chân đường cao S O.'),
  narration('vertex', 'H', 'H là trung điểm của cạnh CD; đoạn SH là trung đoạn của mặt bên SCD.', 'H là trung điểm của cạnh C D; đoạn S H là trung đoạn của mặt bên S C D.'),
  ...(['AB', 'BC', 'CD', 'DA'] as const).map((id) => narration('edge', id, `Đây là cạnh đáy ${id} của hình vuông ABCD.`, `Đây là cạnh đáy ${speechLabel(id)} của hình vuông A B C D.`)),
  ...(['SA', 'SB', 'SC', 'SD'] as const).map((id) => narration('edge', id, `Đây là cạnh bên ${id}, nối đỉnh chóp S với một đỉnh đáy.`, `Đây là cạnh bên ${speechLabel(id)}, nối đỉnh chóp S với một đỉnh đáy.`)),
  narration('edge', 'SO', 'SO là đường cao h của hình chóp, vuông góc với mặt phẳng đáy ABCD tại O.', 'S O là đường cao h của hình chóp, vuông góc với mặt phẳng đáy A B C D tại O.'),
  narration('edge', 'SH', 'SH là trung đoạn d của mặt bên SCD, vuông góc với cạnh đáy CD tại H.', 'S H là trung đoạn d của mặt bên S C D, vuông góc với cạnh đáy C D tại H.'),
  narration('face', 'ABCD', 'ABCD là mặt đáy, một hình vuông.', 'A B C D là mặt đáy, một hình vuông.'),
  ...(['SAB', 'SBC', 'SCD', 'SDA'] as const).map((id) => narration('face', id, `Đây là mặt bên ${id}, một tam giác cân.`, `Đây là mặt bên ${speechLabel(id)}, một tam giác cân.`)),
]

const byTarget = new Map(SQUARE_PYRAMID_NARRATIONS.map((entry) => [`${entry.type}:${entry.id}`, entry] as const))

export function getSquarePyramidNarration(id: string, type: SquarePyramidNarrationTargetType): SquarePyramidNarrationEntry | null {
  return byTarget.get(`${type}:${id}`) ?? null
}

export function displaySquarePyramidLabel(id: string): string {
  return id
}

export function missingSquarePyramidNarrations(model: GeometryModel): string[] {
  const structuralVertexIds = new Set(model.faces.flatMap((face) => face.vertices))
  const targets = [
    ...Object.values(model.vertices).filter((vertex) => vertex.label && structuralVertexIds.has(vertex.id)).map((vertex) => ({ id: vertex.id, type: 'vertex' as const })),
    ...model.specialPoints.map((point) => ({ id: point.id, type: 'vertex' as const })),
    ...model.edges.map((edge) => ({ id: edge.id, type: 'edge' as const })),
    ...model.faces.map((face) => ({ id: face.id, type: 'face' as const })),
  ]
  return targets.filter((target) => !getSquarePyramidNarration(target.id, target.type)).map((target) => `${target.type}:${target.id}`)
}
