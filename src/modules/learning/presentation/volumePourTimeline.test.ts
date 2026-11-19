import { describe, expect, it } from 'vitest'
import {
  nextPourMilestone,
  pourSnapshot,
  POUR_APPROACH_MS,
  POUR_HOLD_MS,
  POUR_REFILL_MS,
  POUR_TOTAL_MS,
  POUR_TRANSFER_MS,
} from './volumePourTimeline'

describe('volume pouring timeline', () => {
  const firstPourEnd = POUR_APPROACH_MS + POUR_TRANSFER_MS
  const cycle = firstPourEnd + POUR_HOLD_MS + POUR_REFILL_MS

  it('starts with a full pyramid and an empty triangular prism', () => {
    expect(pourSnapshot(0)).toMatchObject({
      phase: 'idle', completed: 0, receiverFill: 0, sourceFill: 1,
    })
  })

  it('fills the prism in three equal volume steps and refills the pyramid between pours', () => {
    expect(pourSnapshot(firstPourEnd)).toMatchObject({
      phase: 'hold', completed: 1, receiverFill: 1 / 3, sourceFill: 0,
    })
    expect(pourSnapshot(cycle)).toMatchObject({
      phase: 'approach', completed: 1, receiverFill: 1 / 3, sourceFill: 1,
    })
    expect(pourSnapshot(firstPourEnd + cycle)).toMatchObject({
      phase: 'hold', completed: 2, receiverFill: 2 / 3, sourceFill: 0,
    })
    expect(pourSnapshot(POUR_TOTAL_MS)).toMatchObject({
      phase: 'done', completed: 3, receiverFill: 1, sourceFill: 0,
    })
  })

  it('provides one completed pour per reduced-motion step', () => {
    const first = nextPourMilestone(0)
    const second = nextPourMilestone(first)
    const third = nextPourMilestone(second)
    expect([first, second, third].map((elapsed) => pourSnapshot(elapsed).completed)).toEqual([1, 2, 3])
    expect(third).toBe(POUR_TOTAL_MS)
  })
})
