'use client'

import { useEffect, useId, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Dialog, Modal, ModalOverlay } from 'react-aria-components'
import type { LearningUser } from '@/components/auth/authApi'
import { normalizeTeacherName } from '@/lib/teacherIdentity'

type TeacherTitle = 'thay' | 'co' | ''

function initialTitle(user: LearningUser): TeacherTitle {
  if (user.teacherTitle) return user.teacherTitle
  if (/^thầy\s+/iu.test(user.name)) return 'thay'
  if (/^cô\s+/iu.test(user.name)) return 'co'
  return ''
}

export function ProfileIdentityModalHost() {
  const router = useRouter()
  const formId = useId()
  const [user, setUser] = useState<LearningUser | null>(null)
  const [name, setName] = useState('')
  const [title, setTitle] = useState<TeacherTitle>('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const normalizedName = name.trim().replace(/\s+/g, ' ')
  const valid = normalizedName.length >= 2 && normalizedName.length <= 80
    && (user?.role !== 'teacher' || title !== '')

  useEffect(() => {
    const open = (event: Event) => {
      const nextUser = (event as CustomEvent<LearningUser>).detail
      if (nextUser?.role !== 'teacher' && nextUser?.role !== 'student') return
      setUser(nextUser)
      setName(nextUser.role === 'teacher' ? normalizeTeacherName(nextUser.name) : nextUser.name)
      setTitle(initialTitle(nextUser))
      setError(null)
    }
    window.addEventListener('profile-identity-edit-request', open)
    return () => window.removeEventListener('profile-identity-edit-request', open)
  }, [])

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user || !valid || saving) return
    setSaving(true)
    setError(null)
    try {
      const response = await fetch('/api/profile/identity', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: normalizedName, ...(user.role === 'teacher' ? { teacherTitle: title } : {}) }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || !data.user) throw new Error(data.error ?? 'Chưa lưu được hồ sơ.')
      window.dispatchEvent(new CustomEvent('learning-auth-change', { detail: data.user as LearningUser }))
      setUser(null)
      router.refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa lưu được hồ sơ.')
    } finally {
      setSaving(false)
    }
  }

  return <ModalOverlay isOpen={Boolean(user)} onOpenChange={(open) => { if (!open) setUser(null) }} isDismissable className="account-identity-overlay">
    <Modal className="account-identity-modal">
      <Dialog aria-label="Chỉnh sửa hồ sơ" className="account-identity-dialog">
        <div className="account-identity-heading">
          <div><small>HỒ SƠ CÁ NHÂN</small><h2>Chỉnh sửa tên hiển thị</h2><p>Tên mới sẽ xuất hiện trên tài khoản và các khu vực học tập.</p></div>
          <button type="button" aria-label="Đóng" onClick={() => setUser(null)}>×</button>
        </div>
        <form onSubmit={save}>
          <label htmlFor={`${formId}-name`}>Họ và tên</label>
          <input id={`${formId}-name`} value={name} onChange={(event) => setName(event.target.value)} maxLength={80} autoComplete="name" autoFocus disabled={saving} placeholder="Nhập họ và tên" />
          {user?.role === 'teacher' && <fieldset className="account-identity-titles" disabled={saving}>
            <legend>Danh xưng</legend>
            <label className={title === 'thay' ? 'is-selected' : ''}><input type="radio" name={`${formId}-title`} value="thay" checked={title === 'thay'} onChange={() => setTitle('thay')} />Thầy</label>
            <label className={title === 'co' ? 'is-selected' : ''}><input type="radio" name={`${formId}-title`} value="co" checked={title === 'co'} onChange={() => setTitle('co')} />Cô</label>
          </fieldset>}
          {error && <p className="account-identity-error" role="alert">{error}</p>}
          <div className="account-identity-actions">
            <button type="button" onClick={() => setUser(null)} disabled={saving}>Hủy</button>
            <button type="submit" disabled={!valid || saving}>{saving ? 'Đang lưu...' : 'Xác nhận'}</button>
          </div>
        </form>
      </Dialog>
    </Modal>
  </ModalOverlay>
}
