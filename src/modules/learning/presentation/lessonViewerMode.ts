export type LessonViewerRole = 'admin' | 'teacher' | 'student' | null | undefined

export function isStaffLessonViewer(role: LessonViewerRole) {
  return role === 'admin' || role === 'teacher'
}

export function lessonViewerRoleLabel(role: LessonViewerRole) {
  return role === 'teacher' ? 'Giáo viên' : 'Quản trị viên'
}
