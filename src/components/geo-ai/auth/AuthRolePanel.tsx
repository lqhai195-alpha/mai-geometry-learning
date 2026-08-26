'use client'

import { useEffect, useId, useState, type FormEvent } from 'react'
import { AccountContactPanel } from '@/components/account/AccountContactPanel'
import { StudentLearningRecordTrigger } from '@/components/learning/StudentLearningRecordTrigger'
import { ColorThemeSelector } from '@/components/theme/ColorThemeSelector'
import { safeNextPath } from '@/lib/safeNextPath'

export type LearningUser = {
  id: string
  name: string
  username: string
  role: 'admin' | 'teacher' | 'student'
  mustChangePassword: boolean
}

type EnrollmentClassroom = {
  id: string
  name: string
  gradeLevel: number
}

type TeacherLookup = {
  status: 'idle' | 'loading' | 'found' | 'missing' | 'unavailable'
  name?: string
  academicYearLabel?: string
  classrooms: EnrollmentClassroom[]
  classSelectionEnabled: boolean
}

function normalizeEnrollmentCredential(value: string): string {
  const trimmed = value.trim()
  return /^[\d\s-]+$/.test(trimmed) ? trimmed.replace(/[\s-]+/g, '') : trimmed
}

function isEnrollmentCredential(value: string): boolean {
  return /^\d{4}$/.test(value) || /^mai_inv_[A-Za-z0-9_-]{43}$/.test(value)
}

function ManagementIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 6.5h7v5H4zM13 6.5h7v3h-7zM4 14h7v3.5H4zM13 12h7v5.5h-7z" />
    </svg>
  )
}

function SignOutIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M10 5H5v14h5M13 8l4 4-4 4M8 12h9" />
    </svg>
  )
}

export function notifyLearningAuthChange(user: LearningUser | null) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('learning-auth-change', { detail: user }))
  }
}

export function AuthRolePanel({
  user,
  onUserChange,
  onOpenLearningRecord,
  nextPath,
  initialMode = 'login',
  variant = 'compact',
}: {
  user: LearningUser | null
  onUserChange: (user: LearningUser | null) => void
  onOpenLearningRecord?: () => void
  nextPath?: string | null
  initialMode?: 'login' | 'register'
  variant?: 'compact' | 'dialog'
}) {
  const formId = useId()
  const [mode, setMode] = useState<'login' | 'register'>(initialMode)
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [teacherCode, setTeacherCode] = useState('')
  const [classroomId, setClassroomId] = useState('')
  const [teacherLookup, setTeacherLookup] = useState<TeacherLookup>({
    status: 'idle',
    classrooms: [],
    classSelectionEnabled: false,
  })
  const [newPassword, setNewPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (mode !== 'register') return
    const normalizedCode = normalizeEnrollmentCredential(teacherCode)
    if (!isEnrollmentCredential(normalizedCode)) {
      setTeacherLookup({ status: 'idle', classrooms: [], classSelectionEnabled: false })
      setClassroomId('')
      return
    }

    const controller = new AbortController()
    const timeout = window.setTimeout(async () => {
      setTeacherLookup({ status: 'loading', classrooms: [], classSelectionEnabled: false })
      setClassroomId('')
      try {
        const response = await fetch('/api/auth/enrollment-options', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ teacherInvite: normalizedCode }),
          signal: controller.signal,
        })
        const data = await response.json().catch(() => ({}))
        if (!response.ok) {
          setTeacherLookup({
            status: data.code === 'REGISTRATION_YEAR_NOT_CONFIGURED' ? 'unavailable' : 'missing',
            classrooms: [],
            classSelectionEnabled: false,
          })
          return
        }
        const classrooms = Array.isArray(data.classrooms) ? data.classrooms : []
        setTeacherLookup({
          status: 'found',
          name: data.teacher?.displayName,
          academicYearLabel: data.academicYear?.label,
          classrooms,
          classSelectionEnabled: data.classSelectionEnabled === true,
        })
        if (classrooms.length === 1) setClassroomId(classrooms[0].id)
      } catch (reason) {
        if (!(reason instanceof DOMException && reason.name === 'AbortError')) {
          setTeacherLookup({ status: 'missing', classrooms: [], classSelectionEnabled: false })
        }
      }
    }, 400)

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [mode, teacherCode])

  function changeUser(nextUser: LearningUser | null) {
    onUserChange(nextUser)
    notifyLearningAuthChange(nextUser)
  }

  async function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          mode === 'login' 
            ? { identifier: username, password }
            : { name, username, password, passwordConfirmation, teacherInvite: normalizeEnrollmentCredential(teacherCode), classroomId: classroomId || null }
        ),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Không đăng nhập được.')
      const nextUser = data.user as LearningUser
      notifyLearningAuthChange(nextUser)
      const destination = nextUser.mustChangePassword
        ? '/change-password'
        : safeNextPath(nextPath) ?? '/dashboard'
      window.location.replace(destination)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra.')
    } finally {
      setLoading(false)
    }
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    changeUser(null)
    window.location.assign('/')
  }

  async function changePassword() {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Không đổi được mật khẩu.')
      setNewPassword('')
      const nextUser = { ...user!, mustChangePassword: false }
      notifyLearningAuthChange(nextUser)
      window.location.replace('/dashboard')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không đổi được mật khẩu.')
    } finally {
      setLoading(false)
    }
  }

  const registrationReady = name.trim().length >= 2
    && /^[a-z0-9._-]{3,32}$/.test(username.trim().toLowerCase())
    && password.length >= 6
    && password === passwordConfirmation
    && teacherLookup.status === 'found'
    && (teacherLookup.classrooms.length === 0 || Boolean(classroomId))

  if (user) {
    const roleName = user.role === 'admin' ? 'Quản trị viên' : user.role === 'teacher' ? 'Giáo viên' : 'Học sinh'
    return (
      <div className="account-card" data-role={user.role}>
        <div className="account-card-heading">
          <div className="account-card-avatar" aria-hidden="true">{user.name.trim().slice(0, 1).toUpperCase()}</div>
          <div className="account-card-identity">
            <p>{user.name}</p>
            <small><span>{roleName}</span><i aria-hidden="true" />@{user.username}</small>
          </div>
        </div>
        {(user.role === 'admin' || user.role === 'teacher') && (
          <a href="/management" className="account-card-link">
            <span className="account-card-link-icon"><ManagementIcon /></span>
            <span className="account-card-link-copy">
              <strong>{user.role === 'admin' ? 'Quản lý hệ thống' : 'Không gian giáo viên'}</strong>
              <em>{user.role === 'admin' ? 'Giáo viên, học sinh và kết quả học tập' : 'Học sinh, tiến trình và hỗ trợ tài khoản'}</em>
            </span>
            <i className="account-card-chevron" aria-hidden="true">›</i>
          </a>
        )}
        {user.role === 'student' && <StudentLearningRecordTrigger studentName={user.name} onBeforeOpen={onOpenLearningRecord} />}
        <AccountContactPanel user={user} />
        <ColorThemeSelector />
        {user.mustChangePassword && (
          <div className="account-password-change">
            <p>Mật khẩu tạm cần được đổi trước khi tiếp tục.</p>
            <input value={newPassword} onChange={(event) => setNewPassword(event.target.value)} type="password" placeholder="Mật khẩu mới (6-64 ký tự)" />
            <button type="button" disabled={loading || newPassword.length < 6} onClick={changePassword}>Đổi mật khẩu</button>
          </div>
        )}
        <button type="button" onClick={logout} className="account-card-logout"><SignOutIcon /><span>Đăng xuất</span></button>
      </div>
    )
  }

  return (
    <form
      className={variant === 'dialog' ? 'landing-auth-form' : 'account-auth-form'}
      onSubmit={submit}
      data-mode={mode}
    >
      <div className={variant === 'dialog' ? 'landing-auth-tabs' : 'account-auth-tabs'}>
        {(['login', 'register'] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => { setMode(item); setError(null) }}
            aria-pressed={mode === item}
            className={mode === item ? 'is-active' : ''}
          >
            {item === 'login' ? 'Đăng nhập' : 'Đăng ký học sinh'}
          </button>
        ))}
      </div>
      <div className={variant === 'dialog' ? 'landing-auth-scroll' : undefined}>
        <div className={variant === 'dialog' ? 'landing-auth-fields' : 'account-auth-fields'}>
          {mode === 'register' && (
            <>
              <label className={variant === 'dialog' ? 'landing-auth-field' : 'account-auth-field'} htmlFor={`${formId}-name`}>
                <span>Họ và tên</span>
                <input id={`${formId}-name`} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ví dụ: Nguyễn Minh Anh" autoComplete="name" required />
              </label>
              <label className={variant === 'dialog' ? 'landing-auth-field' : 'account-auth-field'} htmlFor={`${formId}-teacher-code`}>
                <span>Mã mời giáo viên</span>
                <input id={`${formId}-teacher-code`} value={teacherCode} onChange={(e) => setTeacherCode(e.target.value.slice(0, 96))} placeholder="Dán mã mời do giáo viên cung cấp" maxLength={96} autoComplete="one-time-code" spellCheck={false} required />
                {teacherLookup.status === 'loading' && <small>Đang kiểm tra mã mời...</small>}
                {teacherLookup.status === 'found' && <small className="auth-teacher-confirmed">Giáo viên: {teacherLookup.name}</small>}
                {teacherLookup.status === 'missing' && <small className="auth-teacher-missing">Mã mời không hợp lệ hoặc đã hết hạn.</small>}
                {teacherLookup.status === 'unavailable' && <small className="auth-teacher-missing">Năm học chưa mở đăng ký. Em vui lòng liên hệ giáo viên.</small>}
                {teacherLookup.status === 'idle' && <small>Mã mời mới có thời hạn và không chứa thông tin tài khoản.</small>}
              </label>
              {teacherLookup.status === 'found' && teacherLookup.classSelectionEnabled && teacherLookup.classrooms.length > 0 && (
                <label className={variant === 'dialog' ? 'landing-auth-field' : 'account-auth-field'} htmlFor={`${formId}-classroom`}>
                  <span>Lớp đang học</span>
                  <select id={`${formId}-classroom`} value={classroomId} onChange={(event) => setClassroomId(event.target.value)} required>
                    <option value="">Chọn đúng lớp của em</option>
                    {teacherLookup.classrooms.map((classroom) => (
                      <option key={classroom.id} value={classroom.id}>Khối {classroom.gradeLevel} · {classroom.name}</option>
                    ))}
                  </select>
                  <small>Năm học {teacherLookup.academicYearLabel}</small>
                </label>
              )}
              {teacherLookup.status === 'found' && teacherLookup.classSelectionEnabled && teacherLookup.classrooms.length === 0 && (
                <p className="auth-classroom-note">Giáo viên chưa mở lớp. Tài khoản sẽ được tạo ở mục “Chưa xếp lớp”.</p>
              )}
            </>
          )}
          <label className={variant === 'dialog' ? 'landing-auth-field' : 'account-auth-field'} htmlFor={`${formId}-username`}>
            <span>Tên đăng nhập</span>
            <input id={`${formId}-username`} value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Nhập tên đăng nhập" autoCapitalize="none" autoComplete="username" autoFocus={variant === 'dialog' && mode === 'login'} required />
          </label>
          <label className={variant === 'dialog' ? 'landing-auth-field' : 'account-auth-field'} htmlFor={`${formId}-password`}>
            <span>Mật khẩu</span>
            <input id={`${formId}-password`} value={password} onChange={(e) => setPassword(e.target.value)} type="password" placeholder="Nhập mật khẩu" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={mode === 'register' ? 6 : undefined} />
            {mode === 'register' && <small>Ít nhất 6 ký tự, không bắt buộc ký tự đặc biệt.</small>}
          </label>
          {mode === 'register' && (
            <label className={variant === 'dialog' ? 'landing-auth-field' : 'account-auth-field'} htmlFor={`${formId}-password-confirmation`}>
              <span>Nhập lại mật khẩu</span>
              <input id={`${formId}-password-confirmation`} value={passwordConfirmation} onChange={(e) => setPasswordConfirmation(e.target.value)} type="password" placeholder="Nhập lại đúng mật khẩu" autoComplete="new-password" required minLength={6} />
              {passwordConfirmation.length > 0 && password !== passwordConfirmation && <small className="auth-teacher-missing">Hai mật khẩu chưa trùng nhau.</small>}
            </label>
          )}
        </div>
        {error && <p className={variant === 'dialog' ? 'landing-auth-error' : 'account-auth-error'} role="alert">{error}</p>}
      </div>
      <div className={variant === 'dialog' ? 'landing-auth-actions' : undefined}>
        <button
          type="submit"
          disabled={loading || (mode === 'register' && !registrationReady)}
          className={variant === 'dialog' ? 'landing-auth-submit' : 'account-auth-submit'}
        >
          {loading ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản học sinh'}
        </button>
      </div>
    </form>
  )
}
