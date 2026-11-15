'use client'

import type { LearningUser } from '@/components/auth/authApi'

export function ProfileIdentityEditor({ user }: { user: LearningUser }) {
  if (user.role !== 'teacher' && user.role !== 'student') return null

  return <button type="button" className="account-name-edit" aria-label="Chỉnh sửa họ tên" title="Chỉnh sửa họ tên"
    onClick={() => window.dispatchEvent(new CustomEvent('profile-identity-edit-request', { detail: user }))}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16.8-.5 3.7 3.7-.5L18.6 8.6l-3.2-3.2L4 16.8Z" /><path d="m13.9 6.9 3.2 3.2M3.5 20.5h17" /></svg>
  </button>
}
