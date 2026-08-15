import type { GeometryModel } from '@/types/geo-ai'
import { lessonNarrationAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const CONE_NARRATION_REVISION = 2
export type ConeNarrationTargetType = 'vertex' | 'edge' | 'face'

export interface ConeNarrationEntry {
  id: string
  type: ConeNarrationTargetType
  displayLabel: string
  displayText: string
  speechText: string
  audioSrc: string
}

const displayLabels: Record<string, string> = {
  base: 'Mặt đáy',
  lateral: 'Mặt xung quanh',
}

function narration(
  type: ConeNarrationTargetType,
  id: string,
  displayText: string,
  speechText: string,
): ConeNarrationEntry {
  return {
    id,
    type,
    displayLabel: displayLabels[id] ?? id,
    displayText,
    speechText,
    audioSrc: lessonNarrationAudioSrc('cone', type, id, CONE_NARRATION_REVISION),
  }
}

export const CONE_NARRATIONS: readonly ConeNarrationEntry[] = [
  narration('vertex', 'S', 'S là đỉnh của hình nón.', 'S là đỉnh của hình nón.'),
  narration('vertex', 'O', 'O là tâm của mặt đáy hình tròn.', 'O là tâm của mặt đáy hình tròn.'),
  narration('vertex', 'A', 'A thuộc đường tròn đáy; OA là bán kính và SA là một đường sinh.', 'A thuộc đường tròn đáy; O A là bán kính và S A là một đường sinh.'),
  narration('vertex', 'B', 'B thuộc đường tròn đáy; SB là một đường sinh của hình nón.', 'B thuộc đường tròn đáy; S B là một đường sinh của hình nón.'),
  narration('edge', 'SO', 'SO là đường cao h, vuông góc với mặt đáy tại O.', 'S O là đường cao h, vuông góc với mặt đáy tại O.'),
  narration('edge', 'OA', 'OA là một bán kính đáy, có độ dài R.', 'O A là một bán kính đáy, có độ dài R.'),
  narration('edge', 'SA', 'SA là một đường sinh, có độ dài l.', 'S A là một đường sinh, có độ dài l.'),
  narration('edge', 'SB', 'SB là một đường sinh khác và có cùng độ dài với SA.', 'S B là một đường sinh khác và có cùng độ dài với S A.'),
  narration('face', 'base', 'Đây là mặt đáy hình tròn tâm O bán kính R.', 'Đây là mặt đáy hình tròn tâm O bán kính R.'),
  narration('face', 'lateral', 'Đây là mặt xung quanh cong; khi trải phẳng ta được một hình quạt bán kính l.', 'Đây là mặt xung quanh cong; khi trải phẳng ta được một hình quạt có bán kính l.'),
]

const byTarget = new Map(CONE_NARRATIONS.map((entry) => [`${entry.type}:${entry.id}`, entry] as const))

export function getConeNarration(id: string, type: ConeNarrationTargetType): ConeNarrationEntry | null {
  return byTarget.get(`${type}:${id}`) ?? null
}

export function displayConeLabel(id: string): string {
  return displayLabels[id] ?? id
}

export function missingConeNarrations(model: GeometryModel): string[] {
  const targets = [
    ...Object.values(model.vertices).filter((vertex) => vertex.label).map((vertex) => ({ id: vertex.id, type: 'vertex' as const })),
    ...model.specialPoints.map((point) => ({ id: point.id, type: 'vertex' as const })),
    ...model.edges.map((edge) => ({ id: edge.id, type: 'edge' as const })),
    ...model.faces.map((face) => ({ id: face.id, type: 'face' as const })),
  ]
  return targets.filter((target) => !getConeNarration(target.id, target.type)).map((target) => `${target.type}:${target.id}`)
}
