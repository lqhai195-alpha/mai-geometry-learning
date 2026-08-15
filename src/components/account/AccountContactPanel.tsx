'use client'

import { useEffect, useState, type FormEvent } from 'react'
import type { LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import { normalizeVietnamMobileNumber } from '@/lib/vietnamPhone'

type TeacherContact = {
  name: string
  phoneNumber: string | null
  displayPhone: string | null
  telHref: string | null
  zaloHref: string | null
}

function ContactIcon({ kind }: { kind: 'zalo' | 'call' }) {
  return kind === 'call'
    ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.1 3.8 10 8.4 8.3 10c1.1 2.3 3.1 4.3 5.4 5.4l1.7-1.7 4.7 2.9-.8 3.1c-.2.8-.9 1.3-1.7 1.3C9.5 20.5 3.5 14.5 3 6.4c0-.8.5-1.5 1.3-1.7Z" /></svg>
    : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.5h14v10H9l-4 3Z" /><path d="m8 9 2.2 3L13 8l3 4" /></svg>
}

function ContactPersonIcon({ teacher = false }: { teacher?: boolean }) {
  return teacher
    ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9.5 12 6l7 3.5-7 3.5Z" /><path d="M8 11.5v4.2c2.5 1.7 5.5 1.7 8 0v-4.2M19 9.5v5" /></svg>
    : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5h10v15H7z" /><path d="M10 7h4M10 17h4" /></svg>
}

export function AccountContactPanel({ user }: { user: LearningUser }) {
  const [contact, setContact] = useState<TeacherContact | null>(null)
  const [phoneNumber, setPhoneNumber] = useState('')
  const [loading, setLoading] = useState(user.role !== 'admin')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (user.role === 'admin') return
    const controller = new AbortController()
    setLoading(true)
    fetch('/api/profile/contact', { cache: 'no-store', signal: controller.signal })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(data.error ?? 'Không tải được thông tin liên hệ.')
        setContact(data.contact ?? null)
        setPhoneNumber(data.contact?.displayPhone ?? data.contact?.phoneNumber ?? '')
      })
      .catch((reason) => {
        if (!(reason instanceof DOMException && reason.name === 'AbortError')) {
          setError(reason instanceof Error ? reason.message : 'Không tải được thông tin liên hệ.')
        }
      })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [user.id, user.role])

  async function saveContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!normalizeVietnamMobileNumber(phoneNumber)) return
    setSaving(true)
    setSaved(false)
    setError(null)
    try {
      const response = await fetch('/api/profile/contact', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Không lưu được số liên hệ.')
      setContact(data.contact)
      setPhoneNumber(data.contact.displayPhone ?? data.contact.phoneNumber)
      setSaved(true)
      setEditing(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không lưu được số liên hệ.')
    } finally {
      setSaving(false)
    }
  }

  if (user.role === 'admin') return null
  if (loading) return <div className="account-contact-loading"><span /><p>Đang tải thông tin liên hệ...</p></div>

  if (user.role === 'student') {
    return (
      <section className="account-teacher-contact" aria-label="Liên hệ giáo viên phụ trách">
        <div className="account-contact-summary">
          <span className="account-contact-symbol"><ContactPersonIcon teacher /></span>
          <div>
            <small>Giáo viên phụ trách</small>
            <h3>{contact?.name ?? 'Chưa có giáo viên phụ trách'}</h3>
            <p className={contact?.displayPhone ? undefined : 'is-empty'}>{contact?.displayPhone ?? 'Chưa có số liên hệ'}</p>
          </div>
        </div>
        {contact?.displayPhone && (
          <div className="account-contact-actions">
            <a href={contact.zaloHref ?? '#'} target="_blank" rel="noreferrer"><ContactIcon kind="zalo" /><span>Nhắn Zalo</span></a>
            <a href={contact.telHref ?? '#'}><ContactIcon kind="call" /><span>Gọi điện</span></a>
          </div>
        )}
        {error && <small role="alert">{error}</small>}
      </section>
    )
  }

  const validPhone = Boolean(normalizeVietnamMobileNumber(phoneNumber))
  return (
    <section className={`account-contact-editor ${editing ? 'is-editing' : ''}`} aria-label="Số liên hệ giáo viên">
      <div className="account-contact-summary">
        <span className="account-contact-symbol"><ContactPersonIcon /></span>
        <div>
          <small>Thông tin liên hệ</small>
          <h3>{contact?.displayPhone ?? 'Chưa cập nhật'}</h3>
          <p>Dùng cho Zalo và cuộc gọi của học sinh</p>
        </div>
        {!editing && <button type="button" className="account-contact-edit" onClick={() => { setEditing(true); setSaved(false); setError(null) }}>Sửa</button>}
      </div>
      {editing && (
        <form className="account-contact-form" onSubmit={saveContact}>
          <label>
            <span>Số di động Việt Nam</span>
            <input
              value={phoneNumber}
              onChange={(event) => { setPhoneNumber(event.target.value); setSaved(false) }}
              inputMode="tel"
              autoComplete="tel"
              placeholder="Ví dụ: 0901 234 567"
              aria-invalid={phoneNumber.length > 0 && !validPhone}
              autoFocus
              required
            />
          </label>
          {phoneNumber.length > 0 && !validPhone && <p className="account-contact-error">Nhập số di động Việt Nam gồm 10 chữ số.</p>}
          {error && <p className="account-contact-error" role="alert">{error}</p>}
          <div className="account-contact-form-actions">
            <button type="button" onClick={() => { setEditing(false); setPhoneNumber(contact?.displayPhone ?? contact?.phoneNumber ?? ''); setError(null) }}>Huỷ</button>
            <button type="submit" disabled={saving || !validPhone}>{saving ? 'Đang lưu...' : 'Lưu thay đổi'}</button>
          </div>
        </form>
      )}
      {saved && <p className="account-contact-saved" role="status">Đã cập nhật số liên hệ.</p>}
    </section>
  )
}
