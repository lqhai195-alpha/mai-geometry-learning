import { describe, expect, it } from 'vitest'
import {
  formatVietnamMobileNumber,
  normalizeVietnamMobileNumber,
  vietnamMobileContact,
} from './vietnamPhone'

describe('Vietnam teacher contact numbers', () => {
  it('normalizes common local and international mobile formats', () => {
    expect(normalizeVietnamMobileNumber('0901 234 567')).toBe('+84901234567')
    expect(normalizeVietnamMobileNumber('+84 901-234-567')).toBe('+84901234567')
    expect(normalizeVietnamMobileNumber('84901234567')).toBe('+84901234567')
  })

  it('rejects incomplete, landline, and non-mobile values', () => {
    expect(normalizeVietnamMobileNumber('090123')).toBeNull()
    expect(normalizeVietnamMobileNumber('0236 123 4567')).toBeNull()
    expect(normalizeVietnamMobileNumber('0123 456 789')).toBeNull()
  })

  it('formats display, call, and Zalo links from one normalized value', () => {
    expect(formatVietnamMobileNumber('+84901234567')).toBe('0901 234 567')
    expect(vietnamMobileContact('0901 234 567')).toEqual({
      phoneNumber: '+84901234567',
      displayPhone: '0901 234 567',
      telHref: 'tel:+84901234567',
      zaloHref: 'https://zalo.me/84901234567',
    })
  })
})
