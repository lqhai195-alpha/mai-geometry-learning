import type { LearningRole } from '@/lib/learningAuth'

export function canAccessManagement(actor: { role: LearningRole; mustChangePassword: boolean }): boolean {
  return !actor.mustChangePassword && (actor.role === 'admin' || actor.role === 'teacher')
}

export function canManageStudent(
  actor: { id: string; role: LearningRole },
  supervisingTeacherId: string | null,
): boolean {
  return actor.role === 'admin'
    || (actor.role === 'teacher' && supervisingTeacherId === actor.id)
}

export function canTransferStudent(actor: { role: LearningRole }): boolean {
  return actor.role === 'admin'
}

export function canManageTeacherLifecycle(actor: { role: LearningRole }): boolean {
  return actor.role === 'admin'
}

export function canResetManagedPassword(
  actor: { id: string; role: LearningRole },
  target: { role: LearningRole; supervisingTeacherId: string | null },
): boolean {
  if (target.role === 'admin') return false
  if (actor.role === 'admin') return target.role === 'teacher' || target.role === 'student'
  return actor.role === 'teacher'
    && target.role === 'student'
    && target.supervisingTeacherId === actor.id
}
