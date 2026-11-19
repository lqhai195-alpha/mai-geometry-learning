export const POUR_APPROACH_MS = 1100
export const POUR_TRANSFER_MS = 3300
export const POUR_HOLD_MS = 850
export const POUR_REFILL_MS = 1150
export const POUR_TOTAL_MS = 3 * (POUR_APPROACH_MS + POUR_TRANSFER_MS + POUR_HOLD_MS) + 2 * POUR_REFILL_MS

export type PourPhase = 'idle' | 'approach' | 'pour' | 'hold' | 'refill' | 'done'

export type PourSnapshot = {
  phase: PourPhase
  completed: number
  currentPour: number
  receiverFill: number
  sourceFill: number
  approach: number
  tilt: number
  streamVisible: boolean
}

const ease = (value: number) => value * value * (3 - 2 * value)

export function pourSnapshot(elapsedMs: number): PourSnapshot {
  if (elapsedMs <= 0) return {
    phase: 'idle', completed: 0, currentPour: 1, receiverFill: 0,
    sourceFill: 1, approach: 0, tilt: 0, streamVisible: false,
  }

  let remainingMs = Math.min(elapsedMs, POUR_TOTAL_MS)
  for (let completed = 0; completed < 3; completed++) {
    const currentPour = completed + 1
    if (remainingMs < POUR_APPROACH_MS) return {
      phase: 'approach', completed, currentPour, receiverFill: completed / 3,
      sourceFill: 1, approach: ease(remainingMs / POUR_APPROACH_MS),
      tilt: 0, streamVisible: false,
    }
    remainingMs -= POUR_APPROACH_MS

    if (remainingMs < POUR_TRANSFER_MS) {
      const transfer = ease(remainingMs / POUR_TRANSFER_MS)
      return {
        phase: 'pour', completed, currentPour,
        receiverFill: (completed + transfer) / 3,
        sourceFill: 1 - transfer,
        approach: 1,
        tilt: 34 * ease(Math.min(1, remainingMs / 750)),
        streamVisible: remainingMs > 350 && transfer < 0.99,
      }
    }
    remainingMs -= POUR_TRANSFER_MS

    if (remainingMs < POUR_HOLD_MS) return {
      phase: 'hold', completed: currentPour, currentPour,
      receiverFill: currentPour / 3, sourceFill: 0,
      approach: 1, tilt: 34, streamVisible: false,
    }
    remainingMs -= POUR_HOLD_MS

    if (completed < 2) {
      if (remainingMs < POUR_REFILL_MS) {
        const refill = ease(remainingMs / POUR_REFILL_MS)
        return {
          phase: 'refill', completed: currentPour, currentPour: currentPour + 1,
          receiverFill: currentPour / 3, sourceFill: refill,
          approach: 1 - refill, tilt: 34 * (1 - refill), streamVisible: false,
        }
      }
      remainingMs -= POUR_REFILL_MS
    }
  }

  return {
    phase: 'done', completed: 3, currentPour: 3, receiverFill: 1,
    sourceFill: 0, approach: 1, tilt: 34, streamVisible: false,
  }
}

export function nextPourMilestone(elapsedMs: number): number {
  const first = POUR_APPROACH_MS + POUR_TRANSFER_MS
  const cycle = POUR_APPROACH_MS + POUR_TRANSFER_MS + POUR_HOLD_MS + POUR_REFILL_MS
  if (elapsedMs < first) return first
  if (elapsedMs < first + cycle) return first + cycle
  return POUR_TOTAL_MS
}
