const GREETING_TITLE_RE = /^(?:thầy|cô|thay|co)\s+/iu

/** Normalize a greeting name without dropping words from the person's name. */
export function displayNameForGreeting(value: string): string {
  const normalized = value.trim().replace(/\s+/g, ' ')
  if (!normalized) return ''

  return normalized.replace(GREETING_TITLE_RE, '')
}
