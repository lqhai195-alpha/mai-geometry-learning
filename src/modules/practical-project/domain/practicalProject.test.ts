import { describe, expect, it } from 'vitest'
import {
  assertCanCreatePracticalAttempt,
  assertPracticalActivitySubmittable,
  assertPracticalTransition,
  normalizePracticalComment,
  normalizeRedoReason,
  selectPracticalAttemptsToPrune,
  validatePracticalAssets,
} from './practicalProject'

describe('practical project domain', () => {
  it('accepts the supported image and video limits', () => {
    expect(() => validatePracticalAssets([
      { name: 'a.webp', mimeType: 'image/webp', byteSize: 1024 },
      { name: 'b.png', mimeType: 'image/png', byteSize: 2048 },
      { name: 'demo.mp4', mimeType: 'video/mp4', byteSize: 4096, durationSeconds: 60 },
    ])).not.toThrow()
  })

  it.each([
    [[{ name: 'empty.jpg', mimeType: 'image/jpeg', byteSize: 0 }], 'MEDIA_SIZE_INVALID'],
    [[{ name: 'large.png', mimeType: 'image/png', byteSize: 5 * 1024 * 1024 + 1 }], 'IMAGE_TOO_LARGE'],
    [[{ name: 'long.mp4', mimeType: 'video/mp4', byteSize: 1024, durationSeconds: 61 }], 'VIDEO_TOO_LONG'],
    [[{ name: 'clip.mov', mimeType: 'video/quicktime', byteSize: 1024 }], 'MEDIA_TYPE_UNSUPPORTED'],
  ])('rejects invalid media with %s', (assets, code) => {
    expect(() => validatePracticalAssets(assets)).toThrow(expect.objectContaining({ code }))
  })

  it('enforces the simple submission state machine', () => {
    expect(() => assertPracticalTransition('uploading', 'submitted')).not.toThrow()
    expect(() => assertPracticalTransition('submitted', 'redo_requested')).not.toThrow()
    expect(() => assertPracticalTransition('redo_requested', 'uploading')).not.toThrow()
    expect(() => assertPracticalTransition('submitted', 'uploading')).toThrow(expect.objectContaining({ code: 'INVALID_STATUS_TRANSITION' }))
  })

  it('does not allow an overlapping or unsolicited attempt', () => {
    expect(() => assertCanCreatePracticalAttempt(null)).not.toThrow()
    expect(() => assertCanCreatePracticalAttempt('redo_requested')).not.toThrow()
    expect(() => assertCanCreatePracticalAttempt('uploading')).toThrow(expect.objectContaining({ code: 'ATTEMPT_IN_PROGRESS' }))
    expect(() => assertCanCreatePracticalAttempt('submitted')).toThrow(expect.objectContaining({ code: 'REDO_NOT_REQUESTED' }))
  })

  it('accepts submissions only for the real-product activity', () => {
    expect(() => assertPracticalActivitySubmittable('creative_build')).not.toThrow()
    expect(() => assertPracticalActivitySubmittable('basic_build')).toThrow(expect.objectContaining({
      code: 'PRACTICAL_ACTIVITY_NOT_SUBMITTABLE',
    }))
  })

  it('requires a useful redo reason while normal comments do not alter state', () => {
    expect(() => normalizeRedoReason('  ')).toThrow(expect.objectContaining({ code: 'REDO_REASON_REQUIRED' }))
    expect(normalizeRedoReason('  Dán lại mặt bên cho kín. ')).toBe('Dán lại mặt bên cho kín.')
    expect(normalizePracticalComment('  Mặt đáy em làm rất chắc. ')).toBe('Mặt đáy em làm rất chắc.')
  })

  it('keeps only the two latest successful attempts', () => {
    expect(selectPracticalAttemptsToPrune([
      { id: 'a1', attemptNumber: 1, status: 'redo_requested' },
      { id: 'a2', attemptNumber: 2, status: 'redo_requested' },
      { id: 'a3', attemptNumber: 3, status: 'submitted' },
      { id: 'a4', attemptNumber: 4, status: 'uploading' },
    ])).toEqual(['a1'])
  })

})
