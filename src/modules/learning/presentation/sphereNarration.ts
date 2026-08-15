import type { GeometryModel } from '@/types/geo-ai'
import { lessonNarrationAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const SPHERE_NARRATION_REVISION = 2
export type SphereNarrationTargetType = 'vertex' | 'edge' | 'face'

export interface SphereNarrationEntry {
  id: string
  type: SphereNarrationTargetType
  displayLabel: string
  displayText: string
  speechText: string
  audioSrc: string
}

const displayLabels: Record<string, string> = {
  sphere: 'Mặt cầu',
}

function narration(
  type: SphereNarrationTargetType,
  id: string,
  displayText: string,
  speechText: string,
): SphereNarrationEntry {
  return {
    id,
    type,
    displayLabel: displayLabels[id] ?? id,
    displayText,
    speechText,
    audioSrc: lessonNarrationAudioSrc('sphere', type, id, SPHERE_NARRATION_REVISION),
  }
}

export const SPHERE_NARRATIONS: readonly SphereNarrationEntry[] = [
  narration('vertex', 'O', 'O là tâm của mặt cầu và hình cầu.', 'O là tâm của mặt cầu và hình cầu.'),
  narration('vertex', 'A', 'A thuộc mặt cầu và là một đầu mút của đường kính AB.', 'A thuộc mặt cầu và là một đầu mút của đường kính A B.'),
  narration('vertex', 'B', 'B thuộc mặt cầu; AB đi qua tâm O nên là một đường kính.', 'B thuộc mặt cầu; A B đi qua tâm O nên là một đường kính.'),
  narration('vertex', 'M', 'M là một điểm trên mặt cầu; khoảng cách OM bằng bán kính R.', 'M là một điểm trên mặt cầu; khoảng cách O M bằng bán kính R.'),
  narration('edge', 'OM', 'OM là một bán kính của mặt cầu, có độ dài R.', 'O M là một bán kính của mặt cầu, có độ dài R.'),
  narration('edge', 'AB', 'AB là đường kính đi qua tâm O, có độ dài 2R.', 'A B là đường kính đi qua tâm O, có độ dài hai R.'),
  narration('face', 'sphere', 'Đây là mặt cầu: bề mặt cong gồm mọi điểm cách tâm O một khoảng R.', 'Đây là mặt cầu: bề mặt cong gồm mọi điểm cách tâm O một khoảng bằng R.'),
]

const byTarget = new Map(SPHERE_NARRATIONS.map((entry) => [`${entry.type}:${entry.id}`, entry] as const))

export function getSphereNarration(id: string, type: SphereNarrationTargetType): SphereNarrationEntry | null {
  return byTarget.get(`${type}:${id}`) ?? null
}

export function displaySphereLabel(id: string): string {
  return displayLabels[id] ?? id
}

export function missingSphereNarrations(model: GeometryModel): string[] {
  const targets = [
    ...model.specialPoints.map((point) => ({ id: point.id, type: 'vertex' as const })),
    ...model.edges.map((edge) => ({ id: edge.id, type: 'edge' as const })),
    ...model.faces.map((face) => ({ id: face.id, type: 'face' as const })),
  ]
  return targets.filter((target) => !getSphereNarration(target.id, target.type)).map((target) => `${target.type}:${target.id}`)
}
