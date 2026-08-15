import { randomInt } from 'node:crypto'

export const STUDENT_USERNAME_PATTERN = /^[a-z0-9._-]{3,32}$/
export const CLASS_JOIN_CODE_PATTERN = /^[A-Z2-9]{6,12}$/
export const TEACHER_CODE_PATTERN = /^[1-9]\d{3}$/
const CLASS_JOIN_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function normalizeStudentUsername(value: string): string {
  return value.trim().toLowerCase()
}

export function isStudentUsername(value: string): boolean {
  return STUDENT_USERNAME_PATTERN.test(normalizeStudentUsername(value))
}

export function normalizeClassJoinCode(value: string): string {
  return value.trim().toUpperCase().replace(/[\s-]+/g, '')
}

export function isClassJoinCode(value: string): boolean {
  return CLASS_JOIN_CODE_PATTERN.test(normalizeClassJoinCode(value))
}

export function normalizeTeacherCode(value: string): string {
  return value.trim().toUpperCase().replace(/[\s-]+/g, '')
}

export function isTeacherCode(value: string): boolean {
  return TEACHER_CODE_PATTERN.test(normalizeTeacherCode(value))
}

export function generateClassJoinCode(
  random: (max: number) => number = (max) => randomInt(0, max),
  length = 8,
): string {
  return Array.from({ length }, () => CLASS_JOIN_CODE_ALPHABET[random(CLASS_JOIN_CODE_ALPHABET.length)]).join('')
}

export function generateTeacherCode(
  random: (max: number) => number = (max) => randomInt(0, max),
): string {
  return String(1_000 + random(9_000))
}

export function generateTemporaryPassword(random: (max: number) => number = (max) => randomInt(0, max)): string {
  return String(random(1_000_000)).padStart(6, '0')
}
