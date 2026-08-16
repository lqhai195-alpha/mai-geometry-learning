import { INTERACTIVE_LESSON_KEYS } from './interactiveLessonProfile'

export type LessonViewerRole = 'admin' | 'teacher' | 'student' | null | undefined

const IMMERSIVE_LESSON_KEYS = new Set<string>(['cube', ...INTERACTIVE_LESSON_KEYS])

export function isStaffLessonViewer(role: LessonViewerRole) {
  return role === 'admin' || role === 'teacher'
}

export function lessonViewerRoleLabel(role: LessonViewerRole) {
  return role === 'teacher' ? 'Giáo viên' : 'Quản trị viên'
}

export function isImmersiveLessonPath(pathname: string) {
  if (!pathname.startsWith('/learn/')) return false
  const lessonKey = pathname.slice('/learn/'.length).split('/')[0] ?? ''
  return IMMERSIVE_LESSON_KEYS.has(lessonKey)
}
