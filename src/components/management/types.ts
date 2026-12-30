export type ManagementSection = 'overview' | 'classrooms' | 'teachers' | 'students' | 'student-work' | 'exams' | 'practice' | 'question-bank' | 'settings'

export const MANAGEMENT_SECTIONS: ManagementSection[] = [
  'overview',
  'classrooms',
  'teachers',
  'students',
  'student-work',
  'exams',
  'practice',
  'question-bank',
  'settings',
]

export function managementSectionFrom(value: string | string[] | undefined, role: 'admin' | 'teacher'): ManagementSection {
  const candidate = Array.isArray(value) ? value[0] : value
  if (candidate === 'results') return 'students'
  // Exams are no longer exposed in the teacher/admin workspace. Keep the
  // legacy section type for stored links, but send those links to the overview.
  if (candidate === 'exams') return 'overview'
  if (!candidate || !MANAGEMENT_SECTIONS.includes(candidate as ManagementSection)) return 'overview'
  if (role === 'teacher' && candidate === 'teachers') return 'students'
  if (role === 'teacher' && candidate === 'settings') return 'overview'
  return candidate as ManagementSection
}
