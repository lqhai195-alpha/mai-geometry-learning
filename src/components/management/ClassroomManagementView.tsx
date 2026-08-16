'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'

type AcademicYear = {
  id: string
  label: string
  status: string
  registrationOpen: boolean
}

type ClassroomRow = {
  id: string
  name: string
  gradeLevel: number
  status: 'planning' | 'active' | 'closed' | 'archived'
  enrollmentOpen: boolean
  academicYearId: string
  academicYearLabel: string | null
  teacherId: string
  teacherName: string | null
  activeStudentCount: number
}

type TeacherOption = { id: string; name: string; status: string; codeStatus: string }

function classroomStatusLabel(status: ClassroomRow['status']) {
  if (status === 'planning') return 'Đang chuẩn bị'
  if (status === 'active') return 'Đang hoạt động'
  if (status === 'closed') return 'Đã kết thúc'
  return 'Đã lưu trữ'
}

export function ClassroomManagementView({ role, teachers }: { role: 'admin' | 'teacher'; teachers: TeacherOption[] }) {
  const activeTeachers = teachers.filter((teacher) => teacher.status === 'active' && teacher.codeStatus === 'active')
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [classrooms, setClassrooms] = useState<ClassroomRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<{ classroom: ClassroomRow; status: 'closed' | 'archived' } | null>(null)
  const [query, setQuery] = useState('')
  const [yearFilter, setYearFilter] = useState('all')
  const [gradeFilter, setGradeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('current')
  const [form, setForm] = useState({ name: '', academicYearId: '', gradeLevel: '7', teacherId: activeTeachers[0]?.id ?? '', enrollmentOpen: true })

  async function loadData() {
    setLoading(true)
    setError(null)
    try {
      const [yearsResponse, classroomsResponse] = await Promise.all([
        fetch('/api/management/academic-years', { cache: 'no-store' }),
        fetch('/api/management/classrooms', { cache: 'no-store' }),
      ])
      const [yearsData, classroomsData] = await Promise.all([
        yearsResponse.json().catch(() => ({})),
        classroomsResponse.json().catch(() => ({})),
      ])
      if (!yearsResponse.ok) throw new Error(yearsData.error ?? 'Không tải được năm học.')
      if (!classroomsResponse.ok) throw new Error(classroomsData.error ?? 'Không tải được lớp học.')
      const nextYears = (yearsData.academicYears ?? []) as AcademicYear[]
      setAcademicYears(nextYears)
      setClassrooms((classroomsData.classrooms ?? []) as ClassroomRow[])
      setForm((current) => ({
        ...current,
        academicYearId: current.academicYearId || nextYears.find((year) => year.registrationOpen)?.id || nextYears.find((year) => year.status === 'active')?.id || nextYears[0]?.id || '',
        teacherId: current.teacherId || activeTeachers[0]?.id || '',
      }))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được dữ liệu lớp học.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void loadData() }, [])

  const filteredClassrooms = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('vi-VN')
    return classrooms.filter((classroom) => {
      if (normalizedQuery && !`${classroom.name} ${classroom.teacherName ?? ''}`.toLocaleLowerCase('vi-VN').includes(normalizedQuery)) return false
      if (yearFilter !== 'all' && classroom.academicYearId !== yearFilter) return false
      if (gradeFilter !== 'all' && classroom.gradeLevel !== Number(gradeFilter)) return false
      if (statusFilter === 'current' && !['planning', 'active'].includes(classroom.status)) return false
      if (statusFilter !== 'all' && statusFilter !== 'current' && classroom.status !== statusFilter) return false
      return true
    })
  }, [classrooms, gradeFilter, query, statusFilter, yearFilter])

  async function createClassroom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const response = await fetch('/api/management/classrooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          academicYearId: form.academicYearId,
          gradeLevel: Number(form.gradeLevel),
          teacherId: role === 'admin' ? form.teacherId : undefined,
          status: 'active',
          enrollmentOpen: form.enrollmentOpen,
        }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tạo được lớp.')
      setForm((current) => ({ ...current, name: '' }))
      setCreateOpen(false)
      setNotice(`Đã tạo lớp ${data.classroom?.name ?? form.name}.`)
      await loadData()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa tạo được lớp.')
    } finally {
      setBusy(false)
    }
  }

  async function updateClassroom(classroom: ClassroomRow, changes: Record<string, unknown>) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const response = await fetch(`/api/management/classrooms/${classroom.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changes),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa cập nhật được lớp.')
      setConfirmAction(null)
      setNotice(`Đã cập nhật lớp ${classroom.name}.`)
      await loadData()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa cập nhật được lớp.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="management-classrooms-view">
      <div className="management-section-heading">
        <div><span>Tổ chức lớp học</span><h1>Lớp học</h1><p>Quản lý lớp theo năm học, khối và giáo viên phụ trách.</p></div>
        <button type="button" onClick={() => setCreateOpen((open) => !open)} disabled={academicYears.length === 0 || (role === 'admin' && activeTeachers.length === 0)}>
          {createOpen ? 'Đóng biểu mẫu' : 'Tạo lớp mới'}
        </button>
      </div>

      {createOpen && <form className="management-create-strip" onSubmit={(event) => void createClassroom(event)}>
        <header><strong>Tạo lớp mới</strong><small>Lớp được gắn cố định với một năm học và một giáo viên sở hữu.</small></header>
        <label><span>Tên lớp</span><input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="Ví dụ: 8A" required minLength={2} maxLength={80} /></label>
        <label><span>Năm học</span><select value={form.academicYearId} onChange={(event) => setForm((current) => ({ ...current, academicYearId: event.target.value }))} required>{academicYears.filter((year) => ['planning', 'active'].includes(year.status)).map((year) => <option key={year.id} value={year.id}>{year.label}</option>)}</select></label>
        <label><span>Khối</span><select value={form.gradeLevel} onChange={(event) => setForm((current) => ({ ...current, gradeLevel: event.target.value }))}><option value="7">Khối 7</option><option value="8">Khối 8</option><option value="9">Khối 9</option></select></label>
        {role === 'admin' && <label><span>Giáo viên phụ trách</span><select value={form.teacherId} onChange={(event) => setForm((current) => ({ ...current, teacherId: event.target.value }))} required>{activeTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select></label>}
        <label className="management-switch-field"><input type="checkbox" checked={form.enrollmentOpen} onChange={(event) => setForm((current) => ({ ...current, enrollmentOpen: event.target.checked }))} /><span>Cho phép học sinh chọn lớp khi đăng ký</span></label>
        <button type="submit" disabled={busy || form.name.trim().length < 2 || !form.academicYearId || (role === 'admin' && !form.teacherId)}>{busy ? 'Đang tạo...' : 'Tạo lớp'}</button>
      </form>}

      {notice && <p className="management-inline-notice" role="status">{notice}</p>}
      {error && <p className="management-inline-error" role="alert">{error}<button type="button" onClick={() => void loadData()}>Thử lại</button></p>}

      <div className="management-filter-line">
        <label className="is-search"><span>Tìm lớp</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tên lớp hoặc giáo viên" /></label>
        <label><span>Năm học</span><select value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}><option value="all">Tất cả</option>{academicYears.map((year) => <option key={year.id} value={year.id}>{year.label}</option>)}</select></label>
        <label><span>Khối</span><select value={gradeFilter} onChange={(event) => setGradeFilter(event.target.value)}><option value="all">Tất cả</option><option value="7">Khối 7</option><option value="8">Khối 8</option><option value="9">Khối 9</option></select></label>
        <label><span>Trạng thái</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="current">Đang vận hành</option><option value="all">Tất cả</option><option value="planning">Đang chuẩn bị</option><option value="active">Đang hoạt động</option><option value="closed">Đã kết thúc</option><option value="archived">Đã lưu trữ</option></select></label>
      </div>

      {loading ? <div className="management-list-skeleton" aria-label="Đang tải lớp học"><i /><i /><i /></div> : <div className="management-classroom-table">
        <header><span>Lớp</span><span>Phụ trách</span><span>Học sinh</span><span>Đăng ký</span><span>Thao tác</span></header>
        {filteredClassrooms.map((classroom) => <article key={classroom.id}>
          <div data-label="Lớp"><strong>{classroom.name}</strong><small>Khối {classroom.gradeLevel} · {classroom.academicYearLabel ?? 'Chưa rõ năm học'}</small><em data-status={classroom.status}>{classroomStatusLabel(classroom.status)}</em></div>
          <div data-label="Phụ trách"><strong>{classroom.teacherName ?? 'Chưa gán giáo viên'}</strong><small>Mã nội bộ: {classroom.id.slice(0, 8)}</small></div>
          <div data-label="Học sinh"><strong className="is-number">{classroom.activeStudentCount}</strong><small>đang trong lớp</small></div>
          <div data-label="Đăng ký"><button type="button" className={`management-enrollment-toggle ${classroom.enrollmentOpen ? 'is-open' : ''}`} disabled={busy || classroom.status !== 'active'} onClick={() => void updateClassroom(classroom, { enrollmentOpen: !classroom.enrollmentOpen })}><i />{classroom.enrollmentOpen ? 'Đang mở' : 'Đang đóng'}</button></div>
          <div className="management-row-actions" data-label="Thao tác">
            {classroom.status === 'active' && <button type="button" onClick={() => setConfirmAction({ classroom, status: 'closed' })}>Kết thúc lớp</button>}
            {!['archived'].includes(classroom.status) && <button type="button" className="is-muted" onClick={() => setConfirmAction({ classroom, status: 'archived' })}>Lưu trữ</button>}
          </div>
          {confirmAction?.classroom.id === classroom.id && <div className="management-inline-confirm"><p><strong>{confirmAction.status === 'closed' ? 'Kết thúc lớp?' : 'Lưu trữ lớp?'}</strong><span>Học sinh được gỡ khỏi lớp nhưng lịch sử học tập vẫn được giữ.</span></p><button type="button" onClick={() => setConfirmAction(null)}>Hủy</button><button type="button" className="is-confirm" disabled={busy} onClick={() => void updateClassroom(classroom, { status: confirmAction.status })}>Xác nhận</button></div>}
        </article>)}
        {filteredClassrooms.length === 0 && <div className="management-empty-state"><strong>{classrooms.length === 0 ? 'Chưa có lớp học nào' : 'Không có lớp phù hợp'}</strong><p>{classrooms.length === 0 ? 'Tạo lớp đầu tiên sau khi đã cấu hình năm học và giáo viên.' : 'Thử thay đổi từ khóa hoặc bộ lọc.'}</p></div>}
      </div>}
    </section>
  )
}
