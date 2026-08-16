import { describe, expect, it } from 'vitest'
import {
  ACCOUNT_ARCHIVE_RETENTION_SECONDS,
  canPermanentlyDeleteAccount,
  permanentDeletionAvailableAt,
} from './accountLifecycle'

describe('account lifecycle', () => {
  it('allows permanent deletion only after the recovery window', () => {
    const archivedAt = 1_000
    expect(permanentDeletionAvailableAt(archivedAt)).toBe(archivedAt + ACCOUNT_ARCHIVE_RETENTION_SECONDS)
    expect(canPermanentlyDeleteAccount(archivedAt, archivedAt + ACCOUNT_ARCHIVE_RETENTION_SECONDS - 1)).toBe(false)
    expect(canPermanentlyDeleteAccount(archivedAt, archivedAt + ACCOUNT_ARCHIVE_RETENTION_SECONDS)).toBe(true)
    expect(canPermanentlyDeleteAccount(null, Number.MAX_SAFE_INTEGER)).toBe(false)
  })
})
