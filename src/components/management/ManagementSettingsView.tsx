'use client'

import { useEffect, useState, type FormEvent } from 'react'

type AcademicYear = {
  id: string
  label: string
  startAt: number
  endAt: number
  status: 'planning' | 'active' | 'closed' | 'archived'
  registrationOpen: boolean
}

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(new Date(timestamp * 1000))
}

export function ManagementSettingsView({ role }: { role: 'admin' | 'teacher' }) {
  const [years, setYears] = useState<AcademicYear[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [confirmYear, setConfirmYear] = useState<{ year: AcademicYear; status: 'closed' | 'archived' } | null>(null)
  const [form, setForm] = useState({ label: '', startDate: '', endDate: '' })

  async function loadYears() {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/management/academic-years', { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Không tải được năm học.')
      setYears(data.academicYears ?? [])
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được năm học.')
    } finally { setLoading(false) }
  }

  useEffect(() => { void loadYears() }, [])

  async function createYear(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const response = await fetch('/api/management/academic-years', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          label: form.label,
          startAt: Math.floor(new Date(`${form.startDate}T00:00:00`).getTime() / 1000),
          endAt: Math.floor(new Date(`${form.endDate}T23:59:59`).getTime() / 1000),
          status: 'planning',
        }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tạo được năm học.')
      setForm({ label: '', startDate: '', endDate: '' })
      setCreateOpen(false)
      setNotice(`Đã tạo năm học ${data.academicYear?.label ?? form.label}.`)
      await loadYears()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa tạo được năm học.')
    } finally { setBusy(false) }
  }

  async function updateYear(year: AcademicYear, changes: Record<string, unknown>) {
    setBusy(true)
    setError(null)
    try {
      const response = await fetch(`/api/management/academic-years/${year.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changes),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa cập nhật được năm học.')
      setNotice(`Đã cập nhật năm học ${year.label}.`)
      await loadYears()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa cập nhật được năm học.')
    } finally { setBusy(false) }
  }

  return (
    <section className="management-settings-view">
      <div className="management-section-heading">
        <div><h1>Năm học</h1><p>Chỉ một năm được học và một năm được mở đăng ký tại mỗi thời điểm. Kết thúc năm học sau khi các lớp đã kết thúc.</p></div>
        {role === 'admin' && <button type="button" onClick={() => setCreateOpen((open) => !open)}>{createOpen ? 'Đóng biểu mẫu' : 'Tạo năm học'}</button>}
      </div>
      {createOpen && role === 'admin' && <form className="management-create-strip is-year" onSubmit={(event) => void createYear(event)}>
        <header><strong>Tạo năm học</strong><small>Năm học mới bắt đầu ở trạng thái chuẩn bị và chưa mở đăng ký.</small></header>
        <label><span>Nhãn năm học</span><input value={form.label} onChange={(event) => setForm((current) => ({ ...current, label: event.target.value }))} placeholder="2027-2028" pattern="[0-9]{4}-[0-9]{4}" required /></label>
        <label><span>Ngày bắt đầu</span><input type="date" value={form.startDate} onChange={(event) => setForm((current) => ({ ...current, startDate: event.target.value }))} required /></label>
        <label><span>Ngày kết thúc</span><input type="date" value={form.endDate} onChange={(event) => setForm((current) => ({ ...current, endDate: event.target.value }))} required /></label>
        <button type="submit" disabled={busy || !form.label || !form.startDate || !form.endDate}>{busy ? 'Đang tạo...' : 'Tạo năm học'}</button>
      </form>}
      {notice && <p className="management-inline-notice" role="status">{notice}</p>}
      {error && <p className="management-inline-error" role="alert">{error}<button type="button" onClick={() => void loadYears()}>Thử lại</button></p>}
      {loading ? <div className="management-list-skeleton"><i /><i /><i /></div> : <div className="management-year-list">
        {years.map((year) => <article key={year.id}>
          <div><strong>{year.label}</strong><small>{formatDate(year.startAt)} – {formatDate(year.endAt)}</small></div>
          <span data-status={year.status}>{year.status === 'planning' ? 'Đang chuẩn bị' : year.status === 'active' ? 'Đang hoạt động' : year.status === 'closed' ? 'Đã kết thúc' : 'Đã lưu trữ'}</span>
          <div className="management-registration-state"><i className={year.registrationOpen ? 'is-open' : ''} /><span>{year.registrationOpen ? 'Đang mở đăng ký' : 'Đăng ký đang đóng'}</span></div>
          {role === 'admin' && <div className="management-row-actions">
            {year.status === 'planning' && <button type="button" disabled={busy} onClick={() => void updateYear(year, { status: 'active' })}>Kích hoạt</button>}
            {['planning', 'active'].includes(year.status) && <button type="button" disabled={busy} onClick={() => void updateYear(year, { registrationOpen: !year.registrationOpen })}>{year.registrationOpen ? 'Đóng đăng ký' : 'Mở đăng ký'}</button>}
            {year.status === 'active' && <button type="button" disabled={busy} onClick={() => setConfirmYear({ year, status: 'closed' })}>Kết thúc năm học</button>}
            {['planning', 'closed'].includes(year.status) && <button type="button" disabled={busy} onClick={() => setConfirmYear({ year, status: 'archived' })}>Lưu trữ</button>}
          </div>}
          {confirmYear?.year.id === year.id && <div className="management-inline-confirm"><p><strong>{confirmYear.status === 'closed' ? 'Kết thúc năm học?' : 'Lưu trữ năm học?'}</strong><span>Đăng ký sẽ đóng; báo cáo lớp đã kết thúc vẫn xem được.</span></p><button type="button" onClick={() => setConfirmYear(null)}>Hủy</button><button type="button" className="is-confirm" disabled={busy} onClick={() => { void updateYear(year, { status: confirmYear.status }); setConfirmYear(null) }}>Xác nhận</button></div>}
        </article>)}
        {years.length === 0 && <div className="management-empty-state"><strong>Chưa có năm học</strong><p>Quản trị viên cần tạo năm học trước khi giáo viên tạo lớp.</p></div>}
      </div>}
      <section className="management-account-settings"><div><span>Tài khoản của tôi</span><strong>Thông tin liên hệ và giao diện</strong><p>Cập nhật số điện thoại hoặc màu giao diện trong menu tài khoản ở không gian học.</p></div><a href="/dashboard">Mở không gian học</a></section>
    </section>
  )
}
