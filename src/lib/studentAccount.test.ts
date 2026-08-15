import { describe, expect, it } from 'vitest'
import {
  generateClassJoinCode,
  generateTeacherCode,
  generateTemporaryPassword,
  isClassJoinCode,
  isStudentUsername,
  isTeacherCode,
  normalizeClassJoinCode,
  normalizeStudentUsername,
  normalizeTeacherCode,
} from './studentAccount'

describe('student account policy', () => {
  it('normalizes safe username identifiers without requiring email', () => {
    expect(normalizeStudentUsername('  Mai.Lop7  ')).toBe('mai.lop7')
    expect(isStudentUsername('mai_lop7')).toBe(true)
    expect(isStudentUsername('bé mai')).toBe(false)
    expect(isStudentUsername('ab')).toBe(false)
  })

  it('creates a six-digit temporary password including leading zeroes', () => {
    expect(generateTemporaryPassword(() => 42)).toBe('000042')
    expect(generateTemporaryPassword(() => 999999)).toBe('999999')
  })

  it('normalizes class join codes and excludes ambiguous characters', () => {
    expect(normalizeClassJoinCode(' mai7-ab2 ')).toBe('MAI7AB2')
    expect(isClassJoinCode('MAI7AB2')).toBe(true)
    expect(isClassJoinCode('lop 7')).toBe(false)
    expect(generateClassJoinCode(() => 0)).toBe('AAAAAAAA')
  })

  it('normalizes and creates stable teacher codes', () => {
    expect(normalizeTeacherCode(' 12-34 ')).toBe('1234')
    expect(isTeacherCode('1234')).toBe(true)
    expect(isTeacherCode('0123')).toBe(false)
    expect(isTeacherCode('12345')).toBe(false)
    expect(generateTeacherCode(() => 0)).toBe('1000')
    expect(generateTeacherCode(() => 8_999)).toBe('9999')
  })
})
