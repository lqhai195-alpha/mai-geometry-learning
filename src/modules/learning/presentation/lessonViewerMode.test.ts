import { describe, expect, it } from 'vitest'
import { CORE_LESSON_KEYS } from '@/modules/curriculum/domain/lesson'
import { isImmersiveLessonPath, isStaffLessonViewer, lessonViewerRoleLabel } from './lessonViewerMode'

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

  it.each(CORE_LESSON_KEYS)('keeps the app chrome hidden for immersive lesson %s', (lessonKey) => {
    expect(isImmersiveLessonPath(`/learn/${lessonKey}`)).toBe(true)
  })

  it.each(['/dashboard', '/management', '/learn/unknown'])('keeps regular app chrome for %s', (pathname) => {
    expect(isImmersiveLessonPath(pathname)).toBe(false)
  })
})
