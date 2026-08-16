export const ACCOUNT_ARCHIVE_RETENTION_SECONDS = 30 * 24 * 60 * 60

export function permanentDeletionAvailableAt(archivedAt: number | null) {
  return archivedAt === null ? null : archivedAt + ACCOUNT_ARCHIVE_RETENTION_SECONDS
}

export function canPermanentlyDeleteAccount(archivedAt: number | null, now: number) {
  const availableAt = permanentDeletionAvailableAt(archivedAt)
  return availableAt !== null && availableAt <= now
}
