export const TEACHER_TITLES = ['thay', 'co'] as const

export type TeacherTitle = typeof TEACHER_TITLES[number]

const TEACHER_PREFIX = /^(?:thầy|cô)\s+/iu

export function isTeacherTitle(value: unknown): value is TeacherTitle {
  return value === 'thay' || value === 'co'
}

export function normalizeTeacherName(value: string): string {
  return value.trim().replace(TEACHER_PREFIX, '').trim()
}

export function teacherTitleLabel(title: TeacherTitle): 'Thầy' | 'Cô' {
  return title === 'thay' ? 'Thầy' : 'Cô'
}

export function formatTeacherName(name: string, title: TeacherTitle | null | undefined): string {
  const normalizedName = normalizeTeacherName(name)
  if (!title || !normalizedName) return name.trim()
  return `${teacherTitleLabel(title)} ${normalizedName}`
}
