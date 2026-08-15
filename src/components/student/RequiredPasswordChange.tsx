'use client'

import { useState } from 'react'

export function RequiredPasswordChange() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function submit() {
    if (password !== confirmPassword) {
      setError('Hai lần nhập mật khẩu chưa giống nhau.')
      return
    }
    setLoading(true)
    setError(null)
    const response = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) {
      setError(data.error ?? 'Không đổi được mật khẩu.')
      setLoading(false)
      return
    }
    const meResponse = await fetch('/api/auth/me', { cache: 'no-store' })
    const meData = await meResponse.json().catch(() => ({}))
    window.location.replace('/dashboard')
  }

  return (
    <main id="main-content" className="required-password-shell">
      <section>
        <span>Bảo vệ tài khoản</span>
        <h1>Đặt mật khẩu mới</h1>
        <p>Mật khẩu quản trị viên cung cấp chỉ dùng tạm thời. Em hãy chọn mật khẩu riêng trước khi tiếp tục học.</p>
        <label>Mật khẩu mới<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} /></label>
        <label>Nhập lại mật khẩu<input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>
        <small>Cho phép 6-64 ký tự, không bắt buộc chữ hoa, số hoặc ký tự đặc biệt.</small>
        {error && <p role="alert">{error}</p>}
        <button type="button" disabled={loading || password.length < 6 || confirmPassword.length < 6} onClick={() => void submit()}>
          {loading ? 'Đang đổi...' : 'Lưu mật khẩu và tiếp tục'}
        </button>
      </section>
    </main>
  )
}
