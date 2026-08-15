import type { GeometryModel } from '@/types/geo-ai'
import { lessonNarrationAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const CYLINDER_NARRATION_REVISION = 2
export type CylinderNarrationTargetType = 'vertex' | 'edge' | 'face'

export interface CylinderNarrationEntry {
  id: string
  type: CylinderNarrationTargetType
  displayLabel: string
  displayText: string
  speechText: string
  audioSrc: string
}

const displayLabels: Record<string, string> = {
  O1: 'O′',
  OO1: 'OO′',
  O1A: 'O′A',
  bottom: 'Đáy dưới',
  top: 'Đáy trên',
  lateral: 'Mặt xung quanh',
}

function narration(
  type: CylinderNarrationTargetType,
  id: string,
  displayText: string,
  speechText: string,
): CylinderNarrationEntry {
  return {
    id,
    type,
    displayLabel: displayLabels[id] ?? id,
    displayText,
    speechText,
    audioSrc: lessonNarrationAudioSrc('cylinder', type, id, CYLINDER_NARRATION_REVISION),
  }
}

export const CYLINDER_NARRATIONS: readonly CylinderNarrationEntry[] = [
  narration('vertex', 'O', 'O là tâm của mặt đáy dưới.', 'O là tâm của mặt đáy dưới.'),
  narration('vertex', 'O1', 'O′ là tâm của mặt đáy trên.', 'O phẩy là tâm của mặt đáy trên.'),
  narration('vertex', 'A', 'A thuộc đường tròn đáy trên; A và B xác định đường sinh AB.', 'A thuộc đường tròn đáy trên; A và B xác định đường sinh A B.'),
  narration('vertex', 'B', 'B thuộc đường tròn đáy dưới; AB là một đường sinh của hình trụ.', 'B thuộc đường tròn đáy dưới; A B là một đường sinh của hình trụ.'),
  narration('vertex', 'C', 'C thuộc đường tròn đáy dưới; OC là một bán kính đáy.', 'C thuộc đường tròn đáy dưới; O C là một bán kính đáy.'),
  narration('vertex', 'D', 'D thuộc đường tròn đáy trên; CD là một đường sinh của hình trụ.', 'D thuộc đường tròn đáy trên; C D là một đường sinh của hình trụ.'),
  narration('edge', 'OO1', 'OO′ là chiều cao h, vuông góc với hai mặt đáy.', 'O O phẩy là chiều cao h, vuông góc với hai mặt đáy.'),
  narration('edge', 'O1A', 'O′A là một bán kính của mặt đáy trên, có độ dài R.', 'O phẩy A là một bán kính của mặt đáy trên, có độ dài R.'),
  narration('edge', 'OC', 'OC là một bán kính của mặt đáy dưới, có độ dài R.', 'O C là một bán kính của mặt đáy dưới, có độ dài R.'),
  narration('edge', 'AB', 'AB là một đường sinh; độ dài AB bằng chiều cao h.', 'A B là một đường sinh; độ dài A B bằng chiều cao h.'),
  narration('edge', 'CD', 'CD là một đường sinh; CD song song và bằng AB.', 'C D là một đường sinh; C D song song và bằng A B.'),
  narration('face', 'bottom', 'Đây là mặt đáy dưới, một hình tròn tâm O bán kính R.', 'Đây là mặt đáy dưới, một hình tròn tâm O bán kính R.'),
  narration('face', 'top', 'Đây là mặt đáy trên, một hình tròn tâm O′ bán kính R.', 'Đây là mặt đáy trên, một hình tròn tâm O phẩy bán kính R.'),
  narration('face', 'lateral', 'Đây là mặt xung quanh cong; khi trải phẳng ta được hình chữ nhật kích thước 2πR và h.', 'Đây là mặt xung quanh cong; khi trải phẳng ta được hình chữ nhật có chiều dài hai pi R và chiều rộng h.'),
]

const byTarget = new Map(CYLINDER_NARRATIONS.map((entry) => [`${entry.type}:${entry.id}`, entry] as const))

export function getCylinderNarration(id: string, type: CylinderNarrationTargetType): CylinderNarrationEntry | null {
  return byTarget.get(`${type}:${id}`) ?? null
}

export function displayCylinderLabel(id: string): string {
  return displayLabels[id] ?? id
}

export function missingCylinderNarrations(model: GeometryModel): string[] {
  const targets = [
    ...model.specialPoints.map((point) => ({ id: point.id, type: 'vertex' as const })),
    ...model.edges.map((edge) => ({ id: edge.id, type: 'edge' as const })),
    ...model.faces.map((face) => ({ id: face.id, type: 'face' as const })),
  ]
  return targets.filter((target) => !getCylinderNarration(target.id, target.type)).map((target) => `${target.type}:${target.id}`)
}
