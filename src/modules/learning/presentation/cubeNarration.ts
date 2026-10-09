import type { GeometryModel } from '@/types/geo-ai'
import { lessonNarrationAudioSrc } from '@/modules/learning/audio/vbeeAudioConfig'

export const CUBE_NARRATION_REVISION = 2

export type CubeNarrationTargetType = 'vertex' | 'edge' | 'face'

export interface CubeNarrationEntry {
  id: string
  type: CubeNarrationTargetType
  displayLabel: string
  displayText: string
  speechText: string
  audioSrc: string
}

function narration(
  type: CubeNarrationTargetType,
  id: string,
  displayLabel: string,
  displayText: string,
  speechText: string,
  audioSrc = lessonNarrationAudioSrc('cube', type, id, CUBE_NARRATION_REVISION),
): CubeNarrationEntry {
  return {
    id,
    type,
    displayLabel,
    displayText,
    speechText,
    audioSrc,
  }
}

export const CUBE_NARRATIONS: readonly CubeNarrationEntry[] = [
  narration('vertex', 'A', 'A',
    'Đây là đỉnh A. Có ba cạnh gặp nhau tại đây: AB, AD và AA′.',
    'Đây là đỉnh A. Có ba cạnh gặp nhau tại đây: A B, A D và A A phẩy.'),
  narration('vertex', 'B', 'B',
    'Đây là đỉnh B. Có ba cạnh gặp nhau tại đây: AB, BC và BB′.',
    'Đây là đỉnh B. Có ba cạnh gặp nhau tại đây: A B, B C và B B phẩy.'),
  narration('vertex', 'C', 'C',
    'Đây là đỉnh C. Có ba cạnh gặp nhau tại đây: BC, CD và CC′.',
    'Đây là đỉnh C. Có ba cạnh gặp nhau tại đây: B C, C D và C C phẩy.'),
  narration('vertex', 'D', 'D',
    'Đây là đỉnh D. Có ba cạnh gặp nhau tại đây: CD, DA và DD′.',
    'Đây là đỉnh D. Có ba cạnh gặp nhau tại đây: C D, D A và D D phẩy.'),
  narration('vertex', 'A1', 'A′',
    'Đây là đỉnh A′. Có ba cạnh gặp nhau tại đây: A′B′, A′D′ và AA′.',
    'Đây là đỉnh A phẩy. Có ba cạnh gặp nhau tại đây: A phẩy B phẩy, A phẩy D phẩy và A A phẩy.'),
  narration('vertex', 'B1', 'B′',
    'Đây là đỉnh B′. Có ba cạnh gặp nhau tại đây: A′B′, B′C′ và BB′.',
    'Đây là đỉnh B phẩy. Có ba cạnh gặp nhau tại đây: A phẩy B phẩy, B phẩy C phẩy và B B phẩy.'),
  narration('vertex', 'C1', 'C′',
    'Đây là đỉnh C′. Có ba cạnh gặp nhau tại đây: B′C′, C′D′ và CC′.',
    'Đây là đỉnh C phẩy. Có ba cạnh gặp nhau tại đây: B phẩy C phẩy, C phẩy D phẩy và C C phẩy.'),
  narration('vertex', 'D1', 'D′',
    'Đây là đỉnh D′. Có ba cạnh gặp nhau tại đây: C′D′, D′A′ và DD′.',
    'Đây là đỉnh D phẩy. Có ba cạnh gặp nhau tại đây: C phẩy D phẩy, D phẩy A phẩy và D D phẩy.'),

  narration('edge', 'AB', 'AB',
    'Đây là cạnh AB, nối đỉnh A với đỉnh B. Đây là một trong mười hai cạnh bằng nhau của hình lập phương.',
    'Đây là cạnh A B, nối đỉnh A với đỉnh B. Đây là một trong mười hai cạnh bằng nhau của hình lập phương.'),
  narration('edge', 'BC', 'BC',
    'Đây là cạnh BC, nối đỉnh B với đỉnh C. Đây là một trong mười hai cạnh bằng nhau của hình lập phương.',
    'Đây là cạnh B C, nối đỉnh B với đỉnh C. Đây là một trong mười hai cạnh bằng nhau của hình lập phương.'),
  narration('edge', 'CD', 'CD',
    'Đây là cạnh CD, nối đỉnh C với đỉnh D. Đây là một trong mười hai cạnh bằng nhau của hình lập phương.',
    'Đây là cạnh C D, nối đỉnh C với đỉnh D. Đây là một trong mười hai cạnh bằng nhau của hình lập phương.'),
  narration('edge', 'DA', 'DA',
    'Đây là cạnh DA, nối đỉnh D với đỉnh A. Đây là một trong mười hai cạnh bằng nhau của hình lập phương.',
    'Đây là cạnh D A, nối đỉnh D với đỉnh A. Đây là một trong mười hai cạnh bằng nhau của hình lập phương.'),
  narration('edge', 'A1B1', 'A′B′',
    'Đây là cạnh A′B′, nối đỉnh A′ với đỉnh B′. Đây là một trong mười hai cạnh bằng nhau của hình lập phương.',
    'Đây là cạnh A phẩy B phẩy, nối đỉnh A phẩy với đỉnh B phẩy. Đây là một trong mười hai cạnh bằng nhau của hình lập phương.'),
  narration('edge', 'B1C1', 'B′C′',
    'Đây là cạnh B′C′, nối đỉnh B′ với đỉnh C′. Đây là một trong mười hai cạnh bằng nhau của hình lập phương.',
    'Đây là cạnh B phẩy C phẩy, nối đỉnh B phẩy với đỉnh C phẩy. Đây là một trong mười hai cạnh bằng nhau của hình lập phương.'),
  narration('edge', 'C1D1', 'C′D′',
    'Đây là cạnh C′D′, nối đỉnh C′ với đỉnh D′. Đây là một trong mười hai cạnh bằng nhau của hình lập phương.',
    'Đây là cạnh C phẩy D phẩy, nối đỉnh C phẩy với đỉnh D phẩy. Đây là một trong mười hai cạnh bằng nhau của hình lập phương.'),
  narration('edge', 'D1A1', 'D′A′',
    'Đây là cạnh D′A′, nối đỉnh D′ với đỉnh A′. Đây là một trong mười hai cạnh bằng nhau của hình lập phương.',
    'Đây là cạnh D phẩy A phẩy, nối đỉnh D phẩy với đỉnh A phẩy. Đây là một trong mười hai cạnh bằng nhau của hình lập phương.'),
  narration('edge', 'AA1', 'AA′',
    'Đây là cạnh AA′, nối đỉnh A với đỉnh A′. Đây là một trong bốn cạnh nối hai mặt đối diện ABCD và A′B′C′D′.',
    'Đây là cạnh A A phẩy, nối đỉnh A với đỉnh A phẩy. Đây là một trong bốn cạnh nối hai mặt đối diện A B C D và A phẩy B phẩy C phẩy D phẩy.'),
  narration('edge', 'BB1', 'BB′',
    'Đây là cạnh BB′, nối đỉnh B với đỉnh B′. Đây là một trong bốn cạnh nối hai mặt đối diện ABCD và A′B′C′D′.',
    'Đây là cạnh B B phẩy, nối đỉnh B với đỉnh B phẩy. Đây là một trong bốn cạnh nối hai mặt đối diện A B C D và A phẩy B phẩy C phẩy D phẩy.'),
  narration('edge', 'CC1', 'CC′',
    'Đây là cạnh CC′, nối đỉnh C với đỉnh C′. Đây là một trong bốn cạnh nối hai mặt đối diện ABCD và A′B′C′D′.',
    'Đây là cạnh C C phẩy, nối đỉnh C với đỉnh C phẩy. Đây là một trong bốn cạnh nối hai mặt đối diện A B C D và A phẩy B phẩy C phẩy D phẩy.'),
  narration('edge', 'DD1', 'DD′',
    'Đây là cạnh DD′, nối đỉnh D với đỉnh D′. Đây là một trong bốn cạnh nối hai mặt đối diện ABCD và A′B′C′D′.',
    'Đây là cạnh D D phẩy, nối đỉnh D với đỉnh D phẩy. Đây là một trong bốn cạnh nối hai mặt đối diện A B C D và A phẩy B phẩy C phẩy D phẩy.'),

  ...(['AC1', 'BD1', 'CA1', 'DB1'] as const).map((id) => {
    const label = displayCubeLabel(id)
    const speechLabel = (id.match(/[ABCD]1?/g) ?? [id])
      .map((part) => part.endsWith('1') ? `${part[0]} phẩy` : part)
      .join(' ')
    return narration('edge', id, label,
      `Đây là đường chéo ${label}, nối hai đỉnh đối diện và đi qua bên trong hình lập phương.`,
      `Đây là đường chéo ${speechLabel}, nối hai đỉnh đối diện và đi qua bên trong hình lập phương.`,
      `/audio/cube/system-voice/edge-${id.toLowerCase()}.mp3`)
  }),

  narration('face', 'ABCD', 'ABCD',
    'Đây là mặt ABCD. Mặt này là hình vuông và đối diện với mặt A′B′C′D′.',
    'Đây là mặt A B C D. Mặt này là hình vuông và đối diện với mặt A phẩy B phẩy C phẩy D phẩy.'),
  narration('face', 'A1B1C1D1', 'A′B′C′D′',
    'Đây là mặt A′B′C′D′. Mặt này là hình vuông và đối diện với mặt ABCD.',
    'Đây là mặt A phẩy B phẩy C phẩy D phẩy. Mặt này là hình vuông và đối diện với mặt A B C D.'),
  narration('face', 'ABB1A1', 'ABB′A′',
    'Đây là mặt ABB′A′. Mặt này là hình vuông và đối diện với mặt CDD′C′.',
    'Đây là mặt A B B phẩy A phẩy. Mặt này là hình vuông và đối diện với mặt C D D phẩy C phẩy.'),
  narration('face', 'BCC1B1', 'BCC′B′',
    'Đây là mặt BCC′B′. Mặt này là hình vuông và đối diện với mặt DAA′D′.',
    'Đây là mặt B C C phẩy B phẩy. Mặt này là hình vuông và đối diện với mặt D A A phẩy D phẩy.'),
  narration('face', 'CDD1C1', 'CDD′C′',
    'Đây là mặt CDD′C′. Mặt này là hình vuông và đối diện với mặt ABB′A′.',
    'Đây là mặt C D D phẩy C phẩy. Mặt này là hình vuông và đối diện với mặt A B B phẩy A phẩy.'),
  narration('face', 'DAA1D1', 'DAA′D′',
    'Đây là mặt DAA′D′. Mặt này là hình vuông và đối diện với mặt BCC′B′.',
    'Đây là mặt D A A phẩy D phẩy. Mặt này là hình vuông và đối diện với mặt B C C phẩy B phẩy.'),
] as const

const narrationByTarget = new Map(
  CUBE_NARRATIONS.map((entry) => [`${entry.type}:${entry.id}`, entry] as const),
)

export function getCubeNarration(
  id: string,
  type: CubeNarrationTargetType,
): CubeNarrationEntry | null {
  return narrationByTarget.get(`${type}:${id}`) ?? null
}

export function displayCubeLabel(id: string): string {
  return id.replace(/([ABCD])1/g, '$1′')
}

export function missingCubeNarrations(model: GeometryModel): string[] {
  const targets = [
    ...Object.values(model.vertices).filter((vertex) => vertex.label).map((vertex) => ({ id: vertex.id, type: 'vertex' as const })),
    ...model.edges.map((edge) => ({ id: edge.id, type: 'edge' as const })),
    ...model.faces.map((face) => ({ id: face.id, type: 'face' as const })),
  ]

  return targets
    .filter((target) => !getCubeNarration(target.id, target.type))
    .map((target) => `${target.type}:${target.id}`)
}
