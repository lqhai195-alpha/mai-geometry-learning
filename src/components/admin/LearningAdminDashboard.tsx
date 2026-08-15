'use client'

import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Button, Dialog, Modal, ModalOverlay } from 'react-aria-components'
import { normalizeVietnamMobileNumber } from '@/lib/vietnamPhone'
import {
  filterManagedStudents,
  filterManagedTeachers,
  paginateManagementItems,
  type ManagementAccountStatus,
  type StudentResultLevel,
} from './managementFilters'

type ManagedTeacher = {
  id: string
  name: string
  rawName: string
  username: string
  status: string
  mustChangePassword: boolean
  teacherTitle: 'thay' | 'co' | null
  teacherCode: string | null
  codeStatus: string
  phoneNumber: string | null
  displayPhone: string | null
  studentCount: number
}

type ManagedStudent = {
  id: string
  name: string
  username: string
  status: string
  mustChangePassword: boolean
  teacherId: string | null
  teacherName: string | null
  progress: Array<{ lessonKey: string; percent: number; lastActivityAt: number | null }>
  latestActivityAt: number | null
  completedQuizCount: number
  averageScore10: number | null
  bestScore10: number | null
  latestSubmissionAt: number | null
}

type ManagementOverview = {
  role: 'admin' | 'teacher'
  teachers: ManagedTeacher[]
  students: ManagedStudent[]
}

type StudentDetails = {
  student: { id: string; name: string; username: string; teacherName: string | null }
  progress: Array<{ id: string; lessonKey: string; contextKey: string; currentStepId: string; status: string; percent: number; lastActivityAt: number }>
  submissions: Array<{ id: string; shapeKey: string; source: string; score: number; total: number; percent: number; weakTopics: string[]; createdAt: number }>
}

type TemporaryCredential = { name: string; username: string; password: string; teacherCode?: string }
type AdminTab = 'teachers' | 'students'
type AccountDialog =
  | { kind: 'teacher'; mode: 'create' | 'edit'; teacherId?: string }
  | { kind: 'student'; mode: 'create' | 'edit'; studentId?: string }

const MANAGEMENT_PAGE_SIZE = 8

const LESSON_NAMES: Record<string, string> = {
  rectangular_prism: 'Hình hộp chữ nhật',
  cube: 'Hình lập phương',
  triangular_prism: 'Lăng trụ đứng tam giác',
  quadrilateral_prism: 'Lăng trụ đứng tứ giác',
  triangular_pyramid: 'Chóp tam giác đều',
  square_pyramid: 'Chóp tứ giác đều',
  cylinder: 'Hình trụ',
  cone: 'Hình nón',
  sphere: 'Hình cầu',
}

function lessonName(key: string) {
  return LESSON_NAMES[key] ?? key.replaceAll('_', ' ')
}

function formatActivity(timestamp: number | null) {
  if (!timestamp) return 'Chưa có hoạt động'
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(timestamp * 1000))
}

function formatScore10(value: number | null) {
  return value === null ? '—' : `${value.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/10`
}

function progressAverage(student: ManagedStudent) {
  if (student.progress.length === 0) return 0
  return Math.round(student.progress.reduce((sum, item) => sum + item.percent, 0) / student.progress.length)
}

function CopyIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="11" height="11" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></svg> }
function PlusIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg> }
function StudentsIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM15.8 10a2.5 2.5 0 1 0 0-5M3.5 19c.3-3.4 2-5 5-5s4.7 1.6 5 5M14 14c3.7-.4 5.8 1.2 6.2 4.5" /></svg> }
function DetailsIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V9M12 19V5M19 19v-7M3 19h18" /></svg> }
function EditIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 16.5-.8 3.3 3.3-.8L18 8.5 15.5 6 5 16.5ZM13.8 7.7l2.5 2.5" /></svg> }
function KeyIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="12" r="4" /><path d="M12 12h8M17 12v3M20 12v2" /></svg> }
function CloseIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg> }
function SearchIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg> }

function ActionIconButton({ label, tone = 'default', onClick, children }: { label: string; tone?: 'default' | 'strong'; onClick: () => void; children: ReactNode }) {
  return <button type="button" className={`learning-admin-icon-button ${tone === 'strong' ? 'is-strong' : ''}`} aria-label={label} title={label} onClick={onClick}>{children}<span>{label}</span></button>
}

function ManagementFilterBar({
  kind,
  query,
  status,
  teacherId,
  teachers,
  result,
  resultCount,
  showTeacherFilter,
  onQueryChange,
  onStatusChange,
  onTeacherChange,
  onResultChange,
  onClear,
}: {
  kind: 'teacher' | 'student'
  query: string
  status: ManagementAccountStatus
  teacherId: string
  teachers: ManagedTeacher[]
  result: StudentResultLevel
  resultCount: number
  showTeacherFilter: boolean
  onQueryChange: (value: string) => void
  onStatusChange: (value: ManagementAccountStatus) => void
  onTeacherChange: (value: string) => void
  onResultChange: (value: StudentResultLevel) => void
  onClear: () => void
}) {
  const hasFilters = Boolean(query.trim()) || status !== 'all' || teacherId !== 'all' || result !== 'all'
  const noun = kind === 'teacher' ? 'giáo viên' : 'học sinh'

  return (
    <section className="learning-admin-filters" aria-label={`Tìm và lọc ${noun}`}>
      <div className={`learning-admin-filter-grid ${kind === 'student' ? 'is-student' : ''} ${showTeacherFilter ? 'has-teacher-filter' : ''}`}>
        <label className="learning-admin-search-field">
          <span>Tìm nhanh</span>
          <div><SearchIcon /><input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder={`Tên, tài khoản ${kind === 'teacher' ? 'hoặc mã giáo viên' : 'hoặc giáo viên'}`} type="search" /></div>
        </label>
        <label>
          <span>Trạng thái tài khoản</span>
          <select value={status} onChange={(event) => onStatusChange(event.target.value as ManagementAccountStatus)}>
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="password_pending">Cần đổi mật khẩu</option>
          </select>
        </label>
        {kind === 'student' && showTeacherFilter && <label>
          <span>Giáo viên phụ trách</span>
          <select value={teacherId} onChange={(event) => onTeacherChange(event.target.value)}>
            <option value="all">Tất cả giáo viên</option>
            {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}
          </select>
        </label>}
        {kind === 'student' && <label>
          <span>Mức kết quả</span>
          <select value={result} onChange={(event) => onResultChange(event.target.value as StudentResultLevel)}>
            <option value="all">Tất cả kết quả</option>
            <option value="none">Chưa có điểm</option>
            <option value="support">Cần hỗ trợ · dưới 5</option>
            <option value="steady">Đang tiến bộ · 5 đến dưới 8</option>
            <option value="strong">Nắm chắc · từ 8</option>
          </select>
        </label>}
      </div>
      <footer><span>Tìm thấy <strong>{resultCount}</strong> {noun}</span>{hasFilters && <button type="button" onClick={onClear}>Đặt lại bộ lọc</button>}</footer>
    </section>
  )
}

function ManagementPagination({ page, totalPages, start, end, total, itemLabel, onPageChange }: {
  page: number
  totalPages: number
  start: number
  end: number
  total: number
  itemLabel: string
  onPageChange: (page: number) => void
}) {
  return (
    <nav className="learning-admin-pagination" aria-label={`Phân trang ${itemLabel}`}>
      <span>{total === 0 ? `Không có ${itemLabel}` : `Đang xem ${start}–${end} trong ${total} ${itemLabel}`}</span>
      <div>
        <button type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>← Trang trước</button>
        <b>Trang {page}/{totalPages}</b>
        <button type="button" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>Trang sau →</button>
      </div>
    </nav>
  )
}

function StudentTable({ students, selectedStudentId, details, detailsLoading, canEdit, onToggleDetails, onEdit, onResetPassword, emptyMessage }: {
  students: ManagedStudent[]
  selectedStudentId: string | null
  details: StudentDetails | null
  detailsLoading: boolean
  canEdit: boolean
  onToggleDetails: (studentId: string) => void
  onEdit: (student: ManagedStudent) => void
  onResetPassword: (student: ManagedStudent) => void
  emptyMessage: string
}) {
  return (
    <section className="learning-admin-table" aria-label="Danh sách học sinh">
      <header><span>Học sinh</span><span>Tài khoản / giáo viên</span><span>Lộ trình học</span><span>Kết quả</span><span>Thao tác</span></header>
      {students.map((student) => (
        <article key={student.id}>
          <div data-label="Học sinh"><strong>{student.name}</strong><small>{student.status === 'active' ? 'Đang hoạt động' : student.status}</small></div>
          <div data-label="Tài khoản / giáo viên"><b>@{student.username}</b><small>{student.teacherName ?? 'Chưa gán giáo viên'}</small>{student.mustChangePassword && <small>Cần đổi mật khẩu</small>}</div>
          <div data-label="Lộ trình học"><strong>{progressAverage(student)}%</strong><small>{student.progress.length} bài có tiến trình · {formatActivity(student.latestActivityAt)}</small></div>
          <div data-label="Kết quả"><strong>{formatScore10(student.averageScore10)}</strong><small>{student.completedQuizCount} đề đã hoàn thành · cao nhất {formatScore10(student.bestScore10)}</small></div>
          <div className="learning-admin-icon-actions" data-label="Thao tác">
            <ActionIconButton label={selectedStudentId === student.id ? 'Đóng chi tiết' : 'Xem tiến trình'} onClick={() => onToggleDetails(student.id)}><DetailsIcon /></ActionIconButton>
            {canEdit && <ActionIconButton label="Chỉnh sửa thông tin" onClick={() => onEdit(student)}><EditIcon /></ActionIconButton>}
            <ActionIconButton label="Reset mật khẩu" tone="strong" onClick={() => onResetPassword(student)}><KeyIcon /></ActionIconButton>
          </div>
          {selectedStudentId === student.id && (
            <div className="learning-admin-detail">
              {detailsLoading ? <p>Đang tải chi tiết...</p> : details ? <>
                <section><h3>Lộ trình học</h3>{details.progress.length === 0 ? <p>Chưa có tiến trình được lưu.</p> : details.progress.map((item) => <article key={item.id}><div><strong>{lessonName(item.lessonKey)}</strong><small>{item.contextKey === 'self' ? 'Tự học' : 'Bài được giao'} · bước {item.currentStepId}</small></div><b>{item.percent}%</b><small>{formatActivity(item.lastActivityAt)}</small></article>)}</section>
                <section><h3>Kết quả luyện tập</h3>{details.submissions.length === 0 ? <p>Chưa có bài luyện tập đã nộp.</p> : details.submissions.map((item) => <article key={item.id}><div><strong>{lessonName(item.shapeKey)}</strong><small>{item.score}/{item.total} điểm · {item.weakTopics.length > 0 ? `Cần ôn: ${item.weakTopics.join(', ')}` : 'Không có chủ đề yếu'}</small></div><b>{item.percent}%</b><small>{formatActivity(item.createdAt)}</small></article>)}</section>
              </> : <p>Không có dữ liệu chi tiết.</p>}
            </div>
          )}
        </article>
      ))}
      {students.length === 0 && <p>{emptyMessage}</p>}
    </section>
  )
}

export function LearningAdminDashboard({ initialRole }: { initialRole: 'admin' | 'teacher' }) {
  const [overview, setOverview] = useState<ManagementOverview | null>(null)
  const [activeTab, setActiveTab] = useState<AdminTab>(initialRole === 'admin' ? 'teachers' : 'students')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [temporaryCredential, setTemporaryCredential] = useState<TemporaryCredential | null>(null)
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null)
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null)
  const [details, setDetails] = useState<StudentDetails | null>(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [accountDialog, setAccountDialog] = useState<AccountDialog | null>(null)
  const [resetTarget, setResetTarget] = useState<{ id: string; name: string; username: string } | null>(null)
  const [submittingAccount, setSubmittingAccount] = useState(false)
  const [resettingPassword, setResettingPassword] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)
  const [teacherForm, setTeacherForm] = useState({ teacherTitle: 'co' as 'thay' | 'co', name: '', username: '', phoneNumber: '' })
  const [studentForm, setStudentForm] = useState({ name: '', username: '', teacherId: '' })
  const [searchQuery, setSearchQuery] = useState('')
  const [accountStatusFilter, setAccountStatusFilter] = useState<ManagementAccountStatus>('all')
  const [teacherFilter, setTeacherFilter] = useState('all')
  const [resultFilter, setResultFilter] = useState<StudentResultLevel>('all')
  const [listPage, setListPage] = useState(1)

  async function loadOverview() {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/management/overview', { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Không tải được dữ liệu quản lý.')
      setOverview(data.overview)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được dữ liệu quản lý.')
    } finally { setLoading(false) }
  }

  useEffect(() => { void loadOverview() }, [])

  function openCreateDialog(kind: 'teacher' | 'student') {
    setModalError(null)
    if (kind === 'teacher') {
      setTeacherForm({ teacherTitle: 'co', name: '', username: '', phoneNumber: '' })
      setAccountDialog({ kind: 'teacher', mode: 'create' })
    } else {
      setStudentForm({ name: '', username: '', teacherId: overview?.teachers[0]?.id ?? '' })
      setAccountDialog({ kind: 'student', mode: 'create' })
    }
  }

  function openTeacherEdit(teacher: ManagedTeacher) {
    setModalError(null)
    setTeacherForm({ teacherTitle: teacher.teacherTitle === 'thay' ? 'thay' : 'co', name: teacher.rawName, username: teacher.username, phoneNumber: teacher.displayPhone ?? teacher.phoneNumber ?? '' })
    setAccountDialog({ kind: 'teacher', mode: 'edit', teacherId: teacher.id })
  }

  function openStudentEdit(student: ManagedStudent) {
    setModalError(null)
    setStudentForm({ name: student.name, username: student.username, teacherId: student.teacherId ?? overview?.teachers[0]?.id ?? '' })
    setAccountDialog({ kind: 'student', mode: 'edit', studentId: student.id })
  }

  async function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!accountDialog) return
    setSubmittingAccount(true)
    setModalError(null)
    try {
      const isTeacher = accountDialog.kind === 'teacher'
      const isCreate = accountDialog.mode === 'create'
      const endpoint = isTeacher ? (isCreate ? '/api/management/teachers' : `/api/management/teachers/${accountDialog.teacherId}`) : (isCreate ? '/api/management/students' : `/api/management/students/${accountDialog.studentId}`)
      const response = await fetch(endpoint, { method: isCreate ? 'POST' : 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isTeacher ? teacherForm : studentForm) })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa lưu được thông tin tài khoản.')
      if (isCreate) {
        const created = isTeacher ? data.teacher : data.student
        setTemporaryCredential({ name: created.name, username: created.username, password: data.temporaryPassword, teacherCode: isTeacher ? created.teacherCode : undefined })
      }
      setAccountDialog(null)
      await loadOverview()
    } catch (reason) {
      setModalError(reason instanceof Error ? reason.message : 'Chưa lưu được thông tin tài khoản.')
    } finally { setSubmittingAccount(false) }
  }

  async function confirmResetPassword() {
    if (!resetTarget) return
    setResettingPassword(true)
    setModalError(null)
    try {
      const response = await fetch(`/api/management/users/${resetTarget.id}/reset-password`, { method: 'POST' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Không đặt lại được mật khẩu.')
      setTemporaryCredential({ name: resetTarget.name, username: resetTarget.username, password: data.temporaryPassword })
      setResetTarget(null)
      await loadOverview()
    } catch (reason) {
      setModalError(reason instanceof Error ? reason.message : 'Không đặt lại được mật khẩu.')
    } finally { setResettingPassword(false) }
  }

  async function copyCode(code: string, key: string) {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode(key)
      window.setTimeout(() => setCopiedCode((current) => current === key ? null : current), 1_800)
    } catch { setError('Không sao chép được mã. Anh/chị có thể chọn mã và sao chép thủ công.') }
  }

  async function toggleStudentDetails(studentId: string) {
    if (selectedStudentId === studentId) { setSelectedStudentId(null); setDetails(null); return }
    setSelectedStudentId(studentId)
    setDetails(null)
    setDetailsLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/management/students/${studentId}`, { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Không tải được chi tiết học sinh.')
      setDetails(data.details)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được chi tiết học sinh.')
    } finally { setDetailsLoading(false) }
  }

  function resetListSelection() {
    setListPage(1)
    setSelectedStudentId(null)
    setDetails(null)
  }

  function clearListFilters() {
    setSearchQuery('')
    setAccountStatusFilter('all')
    setTeacherFilter('all')
    setResultFilter('all')
    resetListSelection()
  }

  function changeTab(tab: AdminTab) {
    setActiveTab(tab)
    setSelectedTeacherId(null)
    clearListFilters()
  }

  function selectTeacher(teacherId: string | null) {
    setSelectedTeacherId(teacherId)
    clearListFilters()
  }

  function changeListPage(page: number) {
    setListPage(page)
    setSelectedStudentId(null)
    setDetails(null)
  }

  const students = overview?.students ?? []
  const teachers = overview?.teachers ?? []
  const activeRole = overview?.role ?? initialRole
  const selectedTeacher = teachers.find((teacher) => teacher.id === selectedTeacherId) ?? null
  const selectedTeacherStudents = selectedTeacher ? students.filter((student) => student.teacherId === selectedTeacher.id) : []
  const filteredTeachers = filterManagedTeachers(teachers, searchQuery, accountStatusFilter)
  const teacherPage = paginateManagementItems(filteredTeachers, listPage, MANAGEMENT_PAGE_SIZE)
  const visibleStudentPool = selectedTeacher ? selectedTeacherStudents : students
  const filteredStudents = filterManagedStudents(visibleStudentPool, {
    query: searchQuery,
    status: accountStatusFilter,
    teacherId: activeRole === 'admin' && activeTab === 'students' && !selectedTeacher ? teacherFilter : 'all',
    result: resultFilter,
  })
  const studentPage = paginateManagementItems(filteredStudents, listPage, MANAGEMENT_PAGE_SIZE)
  const studentsWithScores = students.filter((student) => student.averageScore10 !== null)
  const averageScore10 = studentsWithScores.length > 0 ? Math.round(studentsWithScores.reduce((sum, student) => sum + (student.averageScore10 ?? 0), 0) / studentsWithScores.length * 10) / 10 : null
  const totalCompletedQuizzes = students.reduce((sum, student) => sum + student.completedQuizCount, 0)
  const teacherPhoneIsValid = Boolean(normalizeVietnamMobileNumber(teacherForm.phoneNumber))
  const teacherFormValid = teacherForm.name.trim().length >= 2 && teacherForm.username.trim().length >= 3 && teacherPhoneIsValid
  const studentFormValid = studentForm.name.trim().length >= 2 && studentForm.username.trim().length >= 3 && Boolean(studentForm.teacherId)
  const editingTeacher = accountDialog?.kind === 'teacher' && accountDialog.mode === 'edit'
  const editingStudent = accountDialog?.kind === 'student' && accountDialog.mode === 'edit'

  return (
    <main id="main-content" className="learning-admin-shell">
      <header className="learning-admin-heading"><div><span>{activeRole === 'teacher' ? 'Không gian giáo viên' : 'Quản trị hệ thống'}</span><h1>{activeRole === 'teacher' ? 'Học sinh của tôi' : 'Tài khoản và học tập'}</h1></div><a href="/dashboard">Trở lại không gian chung</a></header>

      <section className="learning-admin-stats">{activeRole === 'admin' ? <><div><span>Giáo viên</span><strong>{teachers.length}</strong><small>Tài khoản giáo viên trong hệ thống</small></div><div><span>Học sinh</span><strong>{students.length}</strong><small>Toàn bộ tài khoản học sinh</small></div><div><span>Điểm luyện tập trung bình</span><strong>{formatScore10(averageScore10)}</strong><small>Lần làm gần nhất của mỗi đề</small></div></> : <><div><span>Học sinh đang quản lý</span><strong>{students.length}</strong><small>Thuộc mã giáo viên của tài khoản này</small></div><div><span>Đề đã hoàn thành</span><strong>{totalCompletedQuizzes}</strong><small>Không tính trùng các lần làm lại</small></div><div><span>Điểm luyện tập trung bình</span><strong>{formatScore10(averageScore10)}</strong><small>Lần làm gần nhất của mỗi đề</small></div></>}</section>

      {activeRole === 'admin' && <nav className="learning-admin-command-bar" aria-label="Nhóm tài khoản và thao tác tạo mới"><div className="learning-admin-tabs"><button type="button" className={activeTab === 'teachers' ? 'is-active' : ''} aria-pressed={activeTab === 'teachers'} onClick={() => changeTab('teachers')}><span>Giáo viên</span><b>{teachers.length}</b></button><button type="button" className={activeTab === 'students' ? 'is-active' : ''} aria-pressed={activeTab === 'students'} onClick={() => changeTab('students')}><span>Học sinh</span><b>{students.length}</b></button></div><button type="button" className="learning-admin-create-trigger" disabled={activeTab === 'students' && teachers.length === 0} onClick={() => openCreateDialog(activeTab === 'teachers' ? 'teacher' : 'student')}><span className="learning-admin-create-icon"><PlusIcon /></span><span><b>{activeTab === 'teachers' ? 'Thêm giáo viên mới' : 'Thêm học sinh mới'}</b><small>{activeTab === 'teachers' ? 'Tạo mã 4 số và mật khẩu tạm' : teachers.length > 0 ? 'Gán ngay giáo viên phụ trách' : 'Cần tạo giáo viên trước'}</small></span></button></nav>}

      {temporaryCredential && <section className="learning-admin-temp-password" role="alert"><div><span>Thông tin tạm của {temporaryCredential.name}</span><strong>{temporaryCredential.password}</strong></div><p>Tên đăng nhập: <b>@{temporaryCredential.username}</b>{temporaryCredential.teacherCode ? <> · Mã giáo viên: <b>{temporaryCredential.teacherCode}</b></> : null}. Mật khẩu hết hạn sau 24 giờ và phải đổi ở lần đăng nhập đầu tiên.</p><button type="button" onClick={() => setTemporaryCredential(null)}>Đã ghi lại</button></section>}
      {error && <p className="learning-admin-error" role="alert">{error}</p>}

      {loading ? <p className="learning-admin-loading">Đang tải dữ liệu...</p> : <>
        {activeRole === 'admin' && activeTab === 'teachers' && !selectedTeacher && <>
          <ManagementFilterBar
            kind="teacher"
            query={searchQuery}
            status={accountStatusFilter}
            teacherId="all"
            teachers={teachers}
            result="all"
            resultCount={filteredTeachers.length}
            showTeacherFilter={false}
            onQueryChange={(value) => { setSearchQuery(value); resetListSelection() }}
            onStatusChange={(value) => { setAccountStatusFilter(value); resetListSelection() }}
            onTeacherChange={() => undefined}
            onResultChange={() => undefined}
            onClear={clearListFilters}
          />
          <section className="learning-admin-teacher-table" aria-label="Danh sách giáo viên">
            <header><span>Giáo viên</span><span>Tài khoản / liên hệ</span><span>Mã giáo viên</span><span>Học sinh</span><span>Thao tác</span></header>
            {teacherPage.items.map((teacher) => <article key={teacher.id}><div data-label="Giáo viên"><span className="learning-admin-teacher-avatar" aria-hidden="true">{teacher.rawName.slice(0, 1)}</span><div><strong>{teacher.name}</strong><small>{teacher.status === 'active' ? 'Đang hoạt động' : teacher.status}</small></div></div><div data-label="Tài khoản / liên hệ"><b>@{teacher.username}</b><small>{teacher.displayPhone ?? 'Chưa cập nhật số liên hệ'}</small>{teacher.mustChangePassword && <small>Cần đổi mật khẩu</small>}</div><div className="learning-admin-code-cell" data-label="Mã giáo viên"><code>{teacher.teacherCode ?? '—'}</code>{teacher.teacherCode && <button type="button" className="learning-admin-copy" aria-label={`Sao chép mã giáo viên ${teacher.teacherCode}`} onClick={() => void copyCode(teacher.teacherCode!, teacher.id)}><CopyIcon /><span>{copiedCode === teacher.id ? 'Đã sao chép' : 'Sao chép'}</span></button>}</div><div data-label="Học sinh"><strong>{teacher.studentCount}</strong><small>tài khoản</small></div><div className="learning-admin-icon-actions" data-label="Thao tác"><ActionIconButton label="Xem học sinh" onClick={() => selectTeacher(teacher.id)}><StudentsIcon /></ActionIconButton><ActionIconButton label="Chỉnh sửa thông tin" onClick={() => openTeacherEdit(teacher)}><EditIcon /></ActionIconButton><ActionIconButton label="Reset mật khẩu" tone="strong" onClick={() => { setModalError(null); setResetTarget(teacher) }}><KeyIcon /></ActionIconButton></div></article>)}
            {teacherPage.items.length === 0 && <p>{teachers.length === 0 ? 'Chưa có tài khoản giáo viên. Chọn “Thêm giáo viên mới” để bắt đầu.' : 'Không có giáo viên phù hợp với điều kiện tìm kiếm.'}</p>}
          </section>
          <ManagementPagination {...teacherPage} total={filteredTeachers.length} itemLabel="giáo viên" onPageChange={changeListPage} />
        </>}

        {activeRole === 'admin' && activeTab === 'teachers' && selectedTeacher && <section className="learning-admin-teacher-detail-view">
          <header><button type="button" className="learning-admin-back" onClick={() => selectTeacher(null)}>← Danh sách giáo viên</button><div><span>Học sinh do giáo viên quản lý</span><h2>{selectedTeacher.name}</h2><p>@{selectedTeacher.username} · {selectedTeacher.displayPhone ?? 'Chưa có số liên hệ'} · {selectedTeacherStudents.length} học sinh</p></div><div className="learning-admin-teacher-code"><small>Mã giáo viên</small><code>{selectedTeacher.teacherCode ?? '—'}</code>{selectedTeacher.teacherCode && <button type="button" className="learning-admin-copy" onClick={() => void copyCode(selectedTeacher.teacherCode!, `detail-${selectedTeacher.id}`)}><CopyIcon /><span>{copiedCode === `detail-${selectedTeacher.id}` ? 'Đã sao chép' : 'Sao chép mã'}</span></button>}</div></header>
          <ManagementFilterBar kind="student" query={searchQuery} status={accountStatusFilter} teacherId="all" teachers={teachers} result={resultFilter} resultCount={filteredStudents.length} showTeacherFilter={false} onQueryChange={(value) => { setSearchQuery(value); resetListSelection() }} onStatusChange={(value) => { setAccountStatusFilter(value); resetListSelection() }} onTeacherChange={() => undefined} onResultChange={(value) => { setResultFilter(value); resetListSelection() }} onClear={clearListFilters} />
          <StudentTable students={studentPage.items} selectedStudentId={selectedStudentId} details={details} detailsLoading={detailsLoading} canEdit onToggleDetails={(studentId) => void toggleStudentDetails(studentId)} onEdit={openStudentEdit} onResetPassword={(student) => { setModalError(null); setResetTarget(student) }} emptyMessage={selectedTeacherStudents.length === 0 ? `Chưa có học sinh đăng ký bằng mã của ${selectedTeacher.name}.` : 'Không có học sinh phù hợp với điều kiện tìm kiếm.'} />
          <ManagementPagination {...studentPage} total={filteredStudents.length} itemLabel="học sinh" onPageChange={changeListPage} />
        </section>}

        {activeRole === 'admin' && activeTab === 'students' && <>
          <ManagementFilterBar kind="student" query={searchQuery} status={accountStatusFilter} teacherId={teacherFilter} teachers={teachers} result={resultFilter} resultCount={filteredStudents.length} showTeacherFilter onQueryChange={(value) => { setSearchQuery(value); resetListSelection() }} onStatusChange={(value) => { setAccountStatusFilter(value); resetListSelection() }} onTeacherChange={(value) => { setTeacherFilter(value); resetListSelection() }} onResultChange={(value) => { setResultFilter(value); resetListSelection() }} onClear={clearListFilters} />
          <StudentTable students={studentPage.items} selectedStudentId={selectedStudentId} details={details} detailsLoading={detailsLoading} canEdit onToggleDetails={(studentId) => void toggleStudentDetails(studentId)} onEdit={openStudentEdit} onResetPassword={(student) => { setModalError(null); setResetTarget(student) }} emptyMessage={students.length === 0 ? 'Chưa có tài khoản học sinh. Chọn “Thêm học sinh mới” để tạo tài khoản.' : 'Không có học sinh phù hợp với điều kiện tìm kiếm.'} />
          <ManagementPagination {...studentPage} total={filteredStudents.length} itemLabel="học sinh" onPageChange={changeListPage} />
        </>}

        {activeRole === 'teacher' && <>
          <section className="learning-admin-own-code" aria-label="Mã giáo viên của tôi"><div><span>Mã đăng ký học sinh</span><h2>Mã giáo viên của tôi</h2><p>Gửi 4 số này cho học sinh khi các em tạo tài khoản.</p></div>{teachers[0]?.teacherCode ? <div><code>{teachers[0].teacherCode}</code><button type="button" className="learning-admin-copy" onClick={() => void copyCode(teachers[0]!.teacherCode!, 'own-code')}><CopyIcon /><span>{copiedCode === 'own-code' ? 'Đã sao chép' : 'Sao chép mã'}</span></button></div> : <strong>Liên hệ quản trị viên để được cấp mã.</strong>}</section>
          <ManagementFilterBar kind="student" query={searchQuery} status={accountStatusFilter} teacherId="all" teachers={teachers} result={resultFilter} resultCount={filteredStudents.length} showTeacherFilter={false} onQueryChange={(value) => { setSearchQuery(value); resetListSelection() }} onStatusChange={(value) => { setAccountStatusFilter(value); resetListSelection() }} onTeacherChange={() => undefined} onResultChange={(value) => { setResultFilter(value); resetListSelection() }} onClear={clearListFilters} />
          <StudentTable students={studentPage.items} selectedStudentId={selectedStudentId} details={details} detailsLoading={detailsLoading} canEdit={false} onToggleDetails={(studentId) => void toggleStudentDetails(studentId)} onEdit={() => undefined} onResetPassword={(student) => { setModalError(null); setResetTarget(student) }} emptyMessage={students.length === 0 ? 'Chưa có học sinh đăng ký bằng mã giáo viên của tài khoản này.' : 'Không có học sinh phù hợp với điều kiện tìm kiếm.'} />
          <ManagementPagination {...studentPage} total={filteredStudents.length} itemLabel="học sinh" onPageChange={changeListPage} />
        </>}
      </>}

      {accountDialog && <ModalOverlay isOpen isDismissable className="learning-admin-modal-overlay" onOpenChange={(open) => { if (!open && !submittingAccount) setAccountDialog(null) }}><Modal className="learning-admin-modal"><Dialog aria-label={accountDialog.kind === 'teacher' ? editingTeacher ? 'Chỉnh sửa giáo viên' : 'Thêm giáo viên mới' : editingStudent ? 'Chỉnh sửa học sinh' : 'Thêm học sinh mới'}><form onSubmit={(event) => void submitAccount(event)}><header><div><span>{accountDialog.mode === 'create' ? 'Tạo tài khoản' : 'Cập nhật tài khoản'}</span><h2>{accountDialog.kind === 'teacher' ? editingTeacher ? 'Chỉnh sửa giáo viên' : 'Thêm giáo viên mới' : editingStudent ? 'Chỉnh sửa học sinh' : 'Thêm học sinh mới'}</h2><p>{accountDialog.kind === 'teacher' ? accountDialog.mode === 'create' ? 'Hệ thống tạo mã giáo viên 4 số và mật khẩu tạm 6 số.' : 'Mã giáo viên hiện tại được giữ nguyên.' : accountDialog.mode === 'create' ? 'Hệ thống tạo mật khẩu tạm 6 số và gán giáo viên phụ trách.' : 'Có thể chuyển học sinh sang giáo viên phụ trách khác.'}</p></div><Button className="learning-admin-modal-close" onPress={() => setAccountDialog(null)} aria-label="Đóng"><CloseIcon /></Button></header><div className="learning-admin-modal-fields">{accountDialog.kind === 'teacher' ? <><label className="is-compact"><span>Xưng hô</span><select value={teacherForm.teacherTitle} onChange={(event) => setTeacherForm((current) => ({ ...current, teacherTitle: event.target.value as 'thay' | 'co' }))}><option value="co">Cô</option><option value="thay">Thầy</option></select></label><label><span>Họ và tên</span><input value={teacherForm.name} onChange={(event) => setTeacherForm((current) => ({ ...current, name: event.target.value }))} placeholder="Ví dụ: Phan Thị Mai" autoComplete="name" /></label><label><span>Tên đăng nhập</span><input value={teacherForm.username} onChange={(event) => setTeacherForm((current) => ({ ...current, username: event.target.value.toLowerCase() }))} placeholder="Ví dụ: mai.hinhhoc" autoCapitalize="none" autoComplete="off" /></label><label><span>Số điện thoại</span><input value={teacherForm.phoneNumber} onChange={(event) => setTeacherForm((current) => ({ ...current, phoneNumber: event.target.value }))} placeholder="Ví dụ: 0901 234 567" inputMode="tel" autoComplete="tel" aria-invalid={teacherForm.phoneNumber.length > 0 && !teacherPhoneIsValid} /><small>Học sinh sẽ dùng số này để gọi hoặc nhắn Zalo.</small></label></> : <><label><span>Họ và tên</span><input value={studentForm.name} onChange={(event) => setStudentForm((current) => ({ ...current, name: event.target.value }))} placeholder="Ví dụ: Nguyễn Minh Anh" autoComplete="name" /></label><label><span>Tên đăng nhập</span><input value={studentForm.username} onChange={(event) => setStudentForm((current) => ({ ...current, username: event.target.value.toLowerCase() }))} placeholder="Ví dụ: minhanh.7a" autoCapitalize="none" autoComplete="off" /></label><label><span>Giáo viên phụ trách</span><select value={studentForm.teacherId} onChange={(event) => setStudentForm((current) => ({ ...current, teacherId: event.target.value }))}><option value="">Chọn giáo viên</option>{teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name} · mã {teacher.teacherCode ?? '—'}</option>)}</select><small>Học sinh sẽ xuất hiện trong danh sách quản lý của giáo viên này.</small></label></>}</div>{modalError && <p className="learning-admin-modal-error" role="alert">{modalError}</p>}<footer><button type="button" className="is-secondary" disabled={submittingAccount} onClick={() => setAccountDialog(null)}>Hủy</button><button type="submit" disabled={submittingAccount || (accountDialog.kind === 'teacher' ? !teacherFormValid : !studentFormValid)}>{submittingAccount ? 'Đang lưu...' : accountDialog.mode === 'create' ? 'Tạo tài khoản' : 'Lưu thay đổi'}</button></footer></form></Dialog></Modal></ModalOverlay>}

      {resetTarget && <ModalOverlay isOpen isDismissable className="learning-admin-modal-overlay" onOpenChange={(open) => { if (!open && !resettingPassword) setResetTarget(null) }}><Modal className="learning-admin-modal is-confirm"><Dialog aria-label="Xác nhận reset mật khẩu"><section className="learning-admin-confirm-dialog"><span className="learning-admin-confirm-icon"><KeyIcon /></span><h2>Reset mật khẩu?</h2><p>Hệ thống sẽ tạo mật khẩu tạm 6 số cho <b>{resetTarget.name}</b> (@{resetTarget.username}). Phiên đăng nhập cũ sẽ hết hiệu lực.</p>{modalError && <p className="learning-admin-modal-error" role="alert">{modalError}</p>}<footer><button type="button" className="is-secondary" disabled={resettingPassword} onClick={() => setResetTarget(null)}>Hủy</button><button type="button" disabled={resettingPassword} onClick={() => void confirmResetPassword()}>{resettingPassword ? 'Đang reset...' : 'Tạo mật khẩu mới'}</button></footer></section></Dialog></Modal></ModalOverlay>}
    </main>
  )
}
