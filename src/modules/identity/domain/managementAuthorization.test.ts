import { describe, expect, it } from 'vitest'
import {
  canAccessManagement,
  canManageStudent,
  canManageTeacherLifecycle,
  canResetManagedPassword,
  canTransferStudent,
} from './managementAuthorization'

describe('account management authorization', () => {
  it('requires staff to replace a temporary password before using management APIs', () => {
    expect(canAccessManagement({ role: 'teacher', mustChangePassword: false })).toBe(true)
    expect(canAccessManagement({ role: 'admin', mustChangePassword: true })).toBe(false)
    expect(canAccessManagement({ role: 'student', mustChangePassword: false })).toBe(false)
  })

  it('allows teachers to manage only directly supervised students', () => {
    const teacher = { id: 'teacher-1', role: 'teacher' as const }
    expect(canManageStudent(teacher, 'teacher-1')).toBe(true)
    expect(canManageStudent(teacher, 'teacher-2')).toBe(false)
    expect(canManageStudent(teacher, null)).toBe(false)
  })

  it('allows admins to reset staff or student passwords but never admin passwords', () => {
    const admin = { id: 'admin-1', role: 'admin' as const }
    expect(canResetManagedPassword(admin, { role: 'teacher', supervisingTeacherId: null })).toBe(true)
    expect(canResetManagedPassword(admin, { role: 'student', supervisingTeacherId: 'teacher-1' })).toBe(true)
    expect(canResetManagedPassword(admin, { role: 'admin', supervisingTeacherId: null })).toBe(false)
  })

  it('allows a teacher to reset only their own student passwords', () => {
    const teacher = { id: 'teacher-1', role: 'teacher' as const }
    expect(canResetManagedPassword(teacher, { role: 'student', supervisingTeacherId: 'teacher-1' })).toBe(true)
    expect(canResetManagedPassword(teacher, { role: 'student', supervisingTeacherId: 'teacher-2' })).toBe(false)
    expect(canResetManagedPassword(teacher, { role: 'teacher', supervisingTeacherId: null })).toBe(false)
  })

  it('reserves transfers and teacher lifecycle changes for administrators', () => {
    expect(canTransferStudent({ role: 'admin' })).toBe(true)
    expect(canTransferStudent({ role: 'teacher' })).toBe(false)
    expect(canManageTeacherLifecycle({ role: 'admin' })).toBe(true)
    expect(canManageTeacherLifecycle({ role: 'teacher' })).toBe(false)
  })
})
