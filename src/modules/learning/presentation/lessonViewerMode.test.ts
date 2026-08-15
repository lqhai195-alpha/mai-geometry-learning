import { describe, expect, it } from 'vitest'
import { isStaffLessonViewer, lessonViewerRoleLabel } from './lessonViewerMode'

describe('lesson viewer mode', () => {
  it.each(['admin', 'teacher'] as const)('allows %s to view every lesson section without student progress', (role) => {
    expect(isStaffLessonViewer(role)).toBe(true)
  })

  it.each(['student', null, undefined] as const)('does not enable staff viewing for %s', (role) => {
    expect(isStaffLessonViewer(role)).toBe(false)
  })

  it('uses the correct role label in lesson status messages', () => {
    expect(lessonViewerRoleLabel('teacher')).toBe('Giáo viên')
    expect(lessonViewerRoleLabel('admin')).toBe('Quản trị viên')
  })
})
