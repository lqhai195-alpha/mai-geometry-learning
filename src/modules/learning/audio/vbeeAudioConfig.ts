/** Shared, approved Vbee output settings for the whole Mai Geometry project. */
export const VBEE_AUDIO_CONFIG = {
  provider: 'Vbee',
  voiceCode: 'hn_female_ngochuyen_full_48k-fhg',
  speed: 0.96,
  bitrate: 128,
  outputFormat: 'mp3',
  revision: 2,
} as const

export type VbeeNarrationTarget = 'vertex' | 'edge' | 'face'

export function lessonAudioRoot(lessonKey: string, revision: number = VBEE_AUDIO_CONFIG.revision): string {
  return `/audio/${lessonKey}/v${revision}`
}

export function lessonNarrationAudioSrc(
  lessonKey: string,
  type: VbeeNarrationTarget,
  id: string,
  revision: number = VBEE_AUDIO_CONFIG.revision,
): string {
  return `${lessonAudioRoot(lessonKey, revision)}/${type}-${id.toLowerCase()}.mp3`
}

export function lessonFormulaAudioSrc(
  lessonKey: string,
  formulaId: string,
  revision: number = VBEE_AUDIO_CONFIG.revision,
): string {
  return `${lessonAudioRoot(lessonKey, revision)}/formulas/${formulaId}.mp3`
}
