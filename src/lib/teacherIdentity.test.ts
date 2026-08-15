import { describe, expect, it } from 'vitest'
import { formatTeacherName, normalizeTeacherName, teacherTitleLabel } from './teacherIdentity'

describe('teacher identity', () => {
  it('keeps the salutation separate from the personal name', () => {
    expect(normalizeTeacherName('  Cô Mai  ')).toBe('Mai')
    expect(normalizeTeacherName('Thầy Nguyễn Văn Nam')).toBe('Nguyễn Văn Nam')
  })

  it('formats a teacher name without duplicating an existing salutation', () => {
    expect(formatTeacherName('Mai', 'co')).toBe('Cô Mai')
    expect(formatTeacherName('Cô Mai', 'co')).toBe('Cô Mai')
    expect(formatTeacherName('Thầy Nam', 'thay')).toBe('Thầy Nam')
    expect(teacherTitleLabel('thay')).toBe('Thầy')
  })
})
