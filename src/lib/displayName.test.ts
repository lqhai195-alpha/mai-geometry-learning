import { describe, expect, it } from 'vitest'
import { displayNameForGreeting } from './displayName'

describe('displayNameForGreeting', () => {
  it('normalizes whitespace and removes a teacher title', () => {
    expect(displayNameForGreeting('  Cô   Nguyễn   Thị   Mai  ')).toBe('Nguyễn Thị Mai')
  })

  it('keeps every name word instead of truncating by word count', () => {
    expect(displayNameForGreeting('Nguyễn Thị Minh Khai')).toBe('Nguyễn Thị Minh Khai')
  })

  it('does not invent a name for an empty value', () => {
    expect(displayNameForGreeting('   ')).toBe('')
  })
})
