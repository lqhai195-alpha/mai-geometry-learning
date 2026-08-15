import { describe, expect, it } from 'vitest'
import {
  lessonFormulaAudioSrc,
  lessonNarrationAudioSrc,
  VBEE_AUDIO_CONFIG,
} from './vbeeAudioConfig'

describe('VBee project audio config', () => {
  it('keeps the approved voice and output settings centralized', () => {
    expect(VBEE_AUDIO_CONFIG).toMatchObject({
      provider: 'Vbee',
      voiceCode: 'hn_female_ngochuyen_full_48k-fhg',
      speed: 0.96,
      outputFormat: 'mp3',
    })
  })

  it('builds stable lesson asset paths', () => {
    expect(lessonNarrationAudioSrc('triangular_prism', 'vertex', 'A1'))
      .toBe('/audio/triangular_prism/v2/vertex-a1.mp3')
    expect(lessonFormulaAudioSrc('cube', 'volume'))
      .toBe('/audio/cube/v2/formulas/volume.mp3')
  })
})
