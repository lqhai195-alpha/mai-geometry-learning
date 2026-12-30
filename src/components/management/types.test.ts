import { describe, expect, it } from 'vitest'
import { managementSectionFrom } from './types'

describe('managementSectionFrom', () => {
  it('keeps teacher navigation inside the teacher workspace', () => {
    expect(managementSectionFrom('teachers', 'teacher')).toBe('students')
    expect(managementSectionFrom('settings', 'teacher')).toBe('overview')
  })

  it('keeps independent learning workspaces addressable', () => {
    expect(managementSectionFrom('exams', 'teacher')).toBe('overview')
    expect(managementSectionFrom('practice', 'admin')).toBe('practice')
    expect(managementSectionFrom('student-work', 'teacher')).toBe('student-work')
  })
})
