'use client'

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Button, Dialog, Menu, MenuItem, MenuTrigger, Modal, ModalOverlay, Popover } from 'react-aria-components'
import { LearningRecordModal } from '@/components/learning/StudentLearningRecordView'
import { ClassroomManagementView } from '@/components/management/ClassroomManagementView'
import { ExamManagementWorkspace } from '@/components/management/ExamManagementWorkspace'
import { ManagementSettingsView } from '@/components/management/ManagementSettingsView'
import { TeacherInviteManager } from '@/components/management/TeacherInviteManager'
import { PracticeManagementWorkspace } from '@/components/management/PracticeManagementWorkspace'
import { StudentManagementWorkspace } from '@/components/management/StudentManagementWorkspace'
import { StudentWorkManagement } from '@/components/management/StudentWorkManagement'
import { ExercisesViewerPage } from '@/components/geo-ai/educational/ExercisesViewerPage'
import type { ManagementSection } from '@/components/management/types'
import { normalizeVietnamMobileNumber } from '@/lib/vietnamPhone'
import { ManagementOverviewPanel } from '@/components/management/ManagementOverviewPanel'
import { ManagementAccountDialog, type AccountDialog } from '@/components/management/ManagementAccountDialog'
import { ManagementLifecycleDialog, type LifecycleDialog } from '@/components/management/ManagementLifecycleDialog'
import { formatActivity, formatScore10, progressAverage } from '@/components/management/managementFormatting'
import {
  executeLifecycleAction,
  issueTeacherInvite as createTeacherInvite,
  loadDeletionReview,
  loadManagementOverview,
  loadStudentDetails,
  resetManagedPassword,
  saveManagementAccount,
  type LifecycleAction,
  type DeletionReview,
} from '@/components/management/managementApi'
import type {
  ManagedClassroom,
  ManagedStudent,
  ManagedTeacher,
  ManagementOverview,
  StudentDetails,
  TemporaryCredential,
} from '@/components/management/managementModels'
import {
  filterManagedStudents,
  filterManagedTeachers,
  paginateManagementItems,
  type ManagementAccountStatus,
  type StudentResultLevel,
} from './managementFilters'

type AdminTab = 'teachers' | 'students'

const MANAGEMENT_PAGE_SIZE = 8

function accountStatusLabel(status: string) {
  if (status === 'active') return 'Đang hoạt động'
  if (status === 'archived') return 'Đã lưu trữ'
  return status
}

function formatDate(timestamp: number | null) {
  if (!timestamp) return '—'
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(new Date(timestamp * 1000))
}

function CopyIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="11" height="11" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></svg> }
function PlusIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg> }
function StudentsIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM15.8 10a2.5 2.5 0 1 0 0-5M3.5 19c.3-3.4 2-5 5-5s4.7 1.6 5 5M14 14c3.7-.4 5.8 1.2 6.2 4.5" /></svg> }
function DetailsIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V9M12 19V5M19 19v-7M3 19h18" /></svg> }
function EditIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 16.5-.8 3.3 3.3-.8L18 8.5 15.5 6 5 16.5ZM13.8 7.7l2.5 2.5" /></svg> }
function KeyIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="12" r="4" /><path d="M12 12h8M17 12v3M20 12v2" /></svg> }
function SearchIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg> }
function MoreIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg> }

function ActionIconButton({ label, tone = 'default', onClick, children }: { label: string; tone?: 'default' | 'strong'; onClick: () => void; children: ReactNode }) {
  return <button type="button" className={`learning-admin-icon-button ${tone === 'strong' ? 'is-strong' : ''}`} aria-label={label} title={label} onClick={onClick}>{children}<span>{label}</span></button>
}

type ActionMenuItem = { id: string; label: string; tone?: 'default' | 'danger'; onAction: () => void }

function ActionMenu({ label, items }: { label: string; items: ActionMenuItem[] }) {
  return (
    <MenuTrigger>
      <Button className="learning-admin-icon-button learning-admin-more-button" aria-label={label}><MoreIcon /><span>{label}</span></Button>
      <Popover className="learning-admin-action-popover" placement="bottom end">
        <Menu aria-label={label} onAction={(key) => items.find((item) => item.id === key)?.onAction()}>
          {items.map((item) => <MenuItem key={item.id} id={item.id} className={item.tone === 'danger' ? 'is-danger' : ''}>{item.label}</MenuItem>)}
        </Menu>
      </Popover>
    </MenuTrigger>
  )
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
  const hasFilters = Boolean(query.trim()) || status !== 'active' || teacherId !== 'all' || result !== 'all'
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
            <option value="archived">{kind === 'student' ? 'Ngừng sử dụng' : 'Đã lưu trữ'}</option>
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

function StudentTable({ students, canEdit, canTransfer, onViewResults, onEdit, onResetPassword, onLifecycle, emptyMessage }: {
  students: ManagedStudent[]
  canEdit: boolean
  canTransfer: boolean
  onViewResults: (studentId: string) => void
  onEdit: (student: ManagedStudent) => void
  onResetPassword: (student: ManagedStudent) => void
  onLifecycle: (dialog: LifecycleDialog) => void
  emptyMessage: string
}) {
  return (
    <section className="learning-admin-table" aria-label="Danh sách học sinh">
      <header><span>Học sinh</span><span>Tài khoản / giáo viên</span><span>Lộ trình học</span><span>Kết quả</span><span>Thao tác</span></header>
      {students.map((student) => (
        <article key={student.id}>
          <div data-label="Học sinh"><strong>{student.name}</strong><small className={student.status === 'archived' ? 'is-archived' : ''}>{student.status === 'archived' ? 'Ngừng sử dụng' : accountStatusLabel(student.status)}</small>{student.archivedAt && <small>Ngừng sử dụng từ {formatDate(student.archivedAt)}</small>}</div>
          <div data-label="Tài khoản / giáo viên"><b>@{student.username}</b><small>{student.teacherName ?? 'Chưa gán giáo viên'} · {student.classroom?.name ?? 'Chưa xếp lớp'}</small>{student.mustChangePassword && <small>Cần đổi mật khẩu</small>}</div>
          <div data-label="Lộ trình học"><strong>{progressAverage(student)}%</strong><small>{student.progress.length} bài có tiến trình · {formatActivity(student.latestActivityAt)}</small></div>
          <div data-label="Kết quả"><strong>{formatScore10(student.averageScore10)}</strong><small>{student.completedQuizCount} đề đã hoàn thành · cao nhất {formatScore10(student.bestScore10)}</small></div>
          <div className="learning-admin-icon-actions" data-label="Thao tác">
            <ActionIconButton label="Xem kết quả học tập" onClick={() => onViewResults(student.id)}><DetailsIcon /></ActionIconButton>
            {canEdit && student.status === 'active' && <ActionIconButton label="Chỉnh sửa thông tin" onClick={() => onEdit(student)}><EditIcon /></ActionIconButton>}
            <ActionMenu label={`Thao tác khác với ${student.name}`} items={student.status === 'archived' ? [
              ...(canTransfer ? [{ id: 'transfer', label: 'Chuyển giáo viên phụ trách', onAction: () => onLifecycle({ kind: 'student-transfer', student }) }] : []),
              { id: 'restore', label: 'Khôi phục tài khoản', onAction: () => onLifecycle({ kind: 'student-restore', student }) },
              ...(canTransfer ? [{ id: 'purge', label: 'Xóa dữ liệu vĩnh viễn', tone: 'danger' as const, onAction: () => onLifecycle({ kind: 'student-purge', student }) }] : []),
            ] : [
              ...(canTransfer ? [{ id: 'transfer', label: 'Chuyển giáo viên phụ trách', onAction: () => onLifecycle({ kind: 'student-transfer', student }) }] : []),
              { id: 'reset', label: 'Reset mật khẩu', onAction: () => onResetPassword(student) },
              { id: 'archive', label: 'Ngừng sử dụng tài khoản', tone: 'danger' as const, onAction: () => onLifecycle({ kind: 'student-archive', student }) },
              { id: 'discard', label: 'Xóa tài khoản tạo nhầm', tone: 'danger' as const, onAction: () => onLifecycle({ kind: 'student-discard', student }) },
            ]} />
          </div>
        </article>
      ))}
      {students.length === 0 && <p>{emptyMessage}</p>}
    </section>
  )
}

export function LearningAdminDashboard({ initialRole, section, initialStudentView = 'all', initialWorkTab = 'basic_build', initialWorkStudentId, initialWorkSubmissionId }: { initialRole: 'admin' | 'teacher'; section: ManagementSection; initialStudentView?: 'all' | 'practical'; initialWorkTab?: 'basic_build' | 'creative_build' | 'real_world'; initialWorkStudentId?: string; initialWorkSubmissionId?: string }) {
  const activeTab: AdminTab = section === 'teachers' ? 'teachers' : 'students'
  const [overview, setOverview] = useState<ManagementOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [overviewLoadFailed, setOverviewLoadFailed] = useState(false)
  const [temporaryCredential, setTemporaryCredential] = useState<TemporaryCredential | null>(null)
  const [inviteManagerTeacher, setInviteManagerTeacher] = useState<ManagedTeacher | null>(null)
  const [inviteRefreshKey, setInviteRefreshKey] = useState(0)
  const [selectedTeacherId, setSelectedTeacherId] = useState<string | null>(null)
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null)
  const [details, setDetails] = useState<StudentDetails | null>(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [detailsError, setDetailsError] = useState<string | null>(null)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [accountDialog, setAccountDialog] = useState<AccountDialog | null>(null)
  const [lifecycleDialog, setLifecycleDialog] = useState<LifecycleDialog | null>(null)
  const [resetTarget, setResetTarget] = useState<{ id: string; name: string; username: string } | null>(null)
  const [submittingAccount, setSubmittingAccount] = useState(false)
  const [processingLifecycle, setProcessingLifecycle] = useState(false)
  const [resettingPassword, setResettingPassword] = useState(false)
  const [modalError, setModalError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [teacherForm, setTeacherForm] = useState({ teacherTitle: 'co' as 'thay' | 'co', name: '', username: '', phoneNumber: '' })
  const [studentForm, setStudentForm] = useState({ name: '', username: '', teacherId: '', classroomId: '' })
  const [lifecycleReason, setLifecycleReason] = useState('Không còn thuộc phạm vi quản lý')
  const [replacementTeacherId, setReplacementTeacherId] = useState('')
  const [purgeConfirmation, setPurgeConfirmation] = useState('')
  const [restoreUsername, setRestoreUsername] = useState('')
  const [deletionReview, setDeletionReview] = useState<DeletionReview | null>(null)
  const [deletionReviewLoading, setDeletionReviewLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [accountStatusFilter, setAccountStatusFilter] = useState<ManagementAccountStatus>('active')
  const [teacherFilter, setTeacherFilter] = useState('all')
  const [resultFilter, setResultFilter] = useState<StudentResultLevel>('all')
  const [listPage, setListPage] = useState(1)

  async function loadOverview() {
    setLoading(true)
    setError(null)
    try {
      setOverview(await loadManagementOverview())
      setOverviewLoadFailed(false)
    } catch (reason) {
      setOverviewLoadFailed(true)
      setError(reason instanceof Error ? reason.message : 'Không tải được dữ liệu quản lý.')
    } finally { setLoading(false) }
  }

  useEffect(() => { void loadOverview() }, [])

  useEffect(() => {
    if (!lifecycleDialog || !lifecycleDialog.kind.endsWith('-discard')) return
    const account = 'student' in lifecycleDialog ? lifecycleDialog.student : lifecycleDialog.teacher
    const kind = 'student' in lifecycleDialog ? 'student' : 'teacher'
    let cancelled = false
    setDeletionReviewLoading(true)
    void loadDeletionReview(kind, account.id).then((review) => {
      if (!cancelled) setDeletionReview(review)
    }).catch((reason) => {
      if (!cancelled) setModalError(reason instanceof Error ? reason.message : 'Không kiểm tra được điều kiện xóa tài khoản.')
    }).finally(() => { if (!cancelled) setDeletionReviewLoading(false) })
    return () => { cancelled = true }
  }, [lifecycleDialog])

  function openCreateDialog(kind: 'teacher' | 'student') {
    setModalError(null)
    setNotice(null)
    if (kind === 'teacher') {
      setTeacherForm({ teacherTitle: 'co', name: '', username: '', phoneNumber: '' })
      setAccountDialog({ kind: 'teacher', mode: 'create' })
    } else {
      setStudentForm({ name: '', username: '', teacherId: activeTeachers[0]?.id ?? '', classroomId: '' })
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
    setStudentForm({ name: student.name, username: student.username, teacherId: student.teacherId ?? '', classroomId: '' })
    setAccountDialog({ kind: 'student', mode: 'edit', studentId: student.id })
  }

  async function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!accountDialog) return
    setSubmittingAccount(true)
    setModalError(null)
    try {
      const isCreate = accountDialog.mode === 'create'
      const payload = accountDialog.kind === 'teacher'
        ? teacherForm
        : isCreate
          ? { ...studentForm, classroomId: studentForm.classroomId || null }
          : { name: studentForm.name, username: studentForm.username }
      const result = await saveManagementAccount({
        kind: accountDialog.kind,
        mode: accountDialog.mode,
        id: accountDialog.kind === 'teacher' ? accountDialog.teacherId : accountDialog.studentId,
        payload,
      })
      if (result.credential) setTemporaryCredential(result.credential)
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
      setTemporaryCredential(await resetManagedPassword(resetTarget))
      setResetTarget(null)
      await loadOverview()
    } catch (reason) {
      setModalError(reason instanceof Error ? reason.message : 'Không đặt lại được mật khẩu.')
    } finally { setResettingPassword(false) }
  }

  async function issueTeacherInvite(teacher: ManagedTeacher) {
    setModalError(null)
    try {
      setTemporaryCredential(await createTeacherInvite(teacher))
      setInviteRefreshKey((value) => value + 1)
    } catch (reason) {
      setModalError(reason instanceof Error ? reason.message : 'Chưa tạo được mã mời.')
    }
  }

  function openLifecycleDialog(dialog: LifecycleDialog) {
    setModalError(null)
    setNotice(null)
    setLifecycleReason(dialog.kind.includes('archive') ? 'Không còn thuộc phạm vi quản lý' : 'Điều chỉnh giáo viên phụ trách')
    setPurgeConfirmation('')
    setRestoreUsername(dialog.kind === 'student-restore' ? dialog.student.username : '')
    setDeletionReview(null)
    if (dialog.kind === 'student-transfer') {
      setReplacementTeacherId(activeTeachers.find((teacher) => teacher.id !== dialog.student.teacherId)?.id ?? '')
    } else if (dialog.kind === 'teacher-archive') {
      setReplacementTeacherId(activeTeachers.find((teacher) => teacher.id !== dialog.teacher.id)?.id ?? '')
    } else {
      setReplacementTeacherId('')
    }
    setLifecycleDialog(dialog)
  }

  async function submitLifecycleAction() {
    if (!lifecycleDialog) return
    setProcessingLifecycle(true)
    setModalError(null)
    try {
      let action: LifecycleAction
      let successMessage = ''

      if (lifecycleDialog.kind === 'student-discard') {
        action = { kind: 'student-discard', id: lifecycleDialog.student.id, name: lifecycleDialog.student.name, body: { confirmation: purgeConfirmation } }
        successMessage = `Đã xóa tài khoản tạo nhầm của ${lifecycleDialog.student.name}.`
      } else if (lifecycleDialog.kind === 'student-archive') {
        action = { kind: 'student-archive', id: lifecycleDialog.student.id, name: lifecycleDialog.student.name, body: { reason: lifecycleReason } }
        successMessage = `Đã lưu trữ tài khoản của ${lifecycleDialog.student.name}.`
      } else if (lifecycleDialog.kind === 'student-restore') {
        action = { kind: 'student-restore', id: lifecycleDialog.student.id, name: lifecycleDialog.student.name, body: { username: restoreUsername.trim().toLowerCase() } }
        successMessage = `Đã khôi phục tài khoản của ${lifecycleDialog.student.name}.`
      } else if (lifecycleDialog.kind === 'student-transfer') {
        action = { kind: 'student-transfer', id: lifecycleDialog.student.id, name: lifecycleDialog.student.name, body: { newTeacherId: replacementTeacherId, reason: lifecycleReason } }
        successMessage = `Đã chuyển ${lifecycleDialog.student.name} sang giáo viên mới.`
      } else if (lifecycleDialog.kind === 'student-purge') {
        action = { kind: 'student-purge', id: lifecycleDialog.student.id, name: lifecycleDialog.student.name, body: { confirmation: purgeConfirmation } }
        successMessage = `Đã xóa vĩnh viễn dữ liệu của ${lifecycleDialog.student.name}.`
      } else if (lifecycleDialog.kind === 'teacher-discard') {
        action = { kind: 'teacher-discard', id: lifecycleDialog.teacher.id, name: lifecycleDialog.teacher.name, body: { confirmation: purgeConfirmation } }
        successMessage = `Đã xóa tài khoản tạo nhầm của ${lifecycleDialog.teacher.name}.`
      } else if (lifecycleDialog.kind === 'teacher-archive') {
        action = { kind: 'teacher-archive', id: lifecycleDialog.teacher.id, name: lifecycleDialog.teacher.name, body: { reason: lifecycleReason, replacementTeacherId: replacementTeacherId || null } }
        successMessage = `Đã lưu trữ tài khoản của ${lifecycleDialog.teacher.name}.`
      } else {
        action = { kind: 'teacher-restore', id: lifecycleDialog.teacher.id, name: lifecycleDialog.teacher.name }
        successMessage = `Đã khôi phục tài khoản của ${lifecycleDialog.teacher.name}.`
      }

      await executeLifecycleAction(action)
      setLifecycleDialog(null)
      setSelectedTeacherId(null)
      setNotice(successMessage)
      await loadOverview()
    } catch (reason) {
      setModalError(reason instanceof Error ? reason.message : 'Chưa hoàn tất được thao tác tài khoản.')
      if (lifecycleDialog.kind.endsWith('-discard')) {
        const account = 'student' in lifecycleDialog ? lifecycleDialog.student : lifecycleDialog.teacher
        const kind = 'student' in lifecycleDialog ? 'student' : 'teacher'
        try { setDeletionReview(await loadDeletionReview(kind, account.id)) } catch { /* Keep the original action error visible. */ }
      }
    } finally {
      setProcessingLifecycle(false)
    }
  }

  async function copyCode(code: string, key: string) {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode(key)
      window.setTimeout(() => setCopiedCode((current) => current === key ? null : current), 1_800)
    } catch { setError('Không sao chép được mã. Anh/chị có thể chọn mã và sao chép thủ công.') }
  }

  async function openStudentResults(studentId: string) {
    setSelectedStudentId(studentId)
    setDetails(null)
    setDetailsLoading(true)
    setDetailsError(null)
    try {
      setDetails(await loadStudentDetails(studentId))
    } catch (reason) {
      setDetailsError(reason instanceof Error ? reason.message : 'Không tải được chi tiết học sinh.')
    } finally { setDetailsLoading(false) }
  }

  function closeStudentResults() {
    setSelectedStudentId(null)
    setDetails(null)
    setDetailsError(null)
  }

  function resetListSelection() {
    setListPage(1)
    closeStudentResults()
  }

  function clearListFilters() {
    setSearchQuery('')
    setAccountStatusFilter('active')
    setTeacherFilter('all')
    setResultFilter('all')
    resetListSelection()
  }

  function selectTeacher(teacherId: string | null) {
    setSelectedTeacherId(teacherId)
    clearListFilters()
  }

  function changeListPage(page: number) {
    setListPage(page)
    closeStudentResults()
  }

  const students = overview?.students ?? []
  const teachers = overview?.teachers ?? []
  const activeStudents = students.filter((student) => student.status === 'active')
  const activeTeachers = teachers.filter((teacher) => teacher.status === 'active' && teacher.codeStatus === 'active')
  const activeRole = overview?.role ?? initialRole
  const managedClassrooms = overview?.classrooms ?? []
  const workspaceClassrooms = managedClassrooms.map((classroom) => ({
    ...classroom,
    activeStudentCount: activeStudents.filter((student) => student.classroom?.id === classroom.id).length,
  }))
  const managedClassroomCount = managedClassrooms.filter((classroom) => classroom.status !== 'archived').length
  const deployedExamCount = overview?.deployedExamCount ?? 0
  const selectedStudent = students.find((student) => student.id === selectedStudentId) ?? null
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
  const studentsWithScores = activeStudents.filter((student) => student.averageScore10 !== null)
  const averageScore10 = studentsWithScores.length > 0 ? Math.round(studentsWithScores.reduce((sum, student) => sum + (student.averageScore10 ?? 0), 0) / studentsWithScores.length * 10) / 10 : null
  const editingTeacher = accountDialog?.kind === 'teacher' && accountDialog.mode === 'edit'
  const editingStudent = accountDialog?.kind === 'student' && accountDialog.mode === 'edit'
  const teacherPhoneIsValid = Boolean(normalizeVietnamMobileNumber(teacherForm.phoneNumber))
  const teacherFormValid = teacherForm.name.trim().length >= 2 && teacherForm.username.trim().length >= 3 && teacherPhoneIsValid
  const studentFormValid = studentForm.name.trim().length >= 2 && studentForm.username.trim().length >= 3 && (editingStudent || Boolean(studentForm.teacherId))
  const sectionCopy: Record<ManagementSection, string> = {
    overview: 'Tổng quan',
    classrooms: 'Lớp học',
    teachers: 'Giáo viên',
    students: activeRole === 'teacher' ? 'Học sinh của tôi' : 'Học sinh',
    'student-work': 'Bài làm học sinh',
    exams: 'Bài kiểm tra',
    practice: 'Tự luyện',
    'question-bank': 'Kho đề',
    settings: 'Năm học',
  }

  return (
    <main id="main-content" className={`learning-admin-shell ${section === 'overview' ? 'is-overview' : ''} ${section === 'overview' && activeRole === 'teacher' ? 'is-teacher-overview' : ''}`}>
      {!['classrooms', 'settings'].includes(section) && <header className={`management-section-heading learning-admin-page-heading ${section === 'overview' ? 'is-overview' : ''} ${section === 'overview' && activeRole === 'teacher' ? 'is-teacher-overview' : ''}`}><div><h1>{sectionCopy[section]}</h1></div>{section === 'overview' && activeRole === 'teacher' && teachers[0] && <aside className="management-overview-teacher-code" aria-label="Mã mời học sinh"><span>Mã mời học sinh</span><button type="button" onClick={() => void issueTeacherInvite(teachers[0]!)}>Tạo mã mời 30 ngày</button><button type="button" onClick={() => setInviteManagerTeacher(teachers[0]!)}>Quản lý mã mời</button></aside>}{((activeRole === 'admin' && section === 'teachers') || section === 'students') && <button type="button" disabled={section === 'students' && activeTeachers.length === 0} onClick={() => openCreateDialog(section === 'teachers' ? 'teacher' : 'student')}><PlusIcon />{section === 'teachers' ? 'Thêm giáo viên' : 'Thêm học sinh'}</button>}</header>}

      {temporaryCredential && <section className="learning-admin-temp-password" role="alert"><div><span>Thông tin chỉ hiển thị một lần của {temporaryCredential.name}</span>{temporaryCredential.password && <strong>{temporaryCredential.password}</strong>}</div><p>Tên đăng nhập: <b>@{temporaryCredential.username}</b>{temporaryCredential.password ? <>. Mật khẩu hết hạn sau 24 giờ và phải đổi ở lần đăng nhập đầu tiên. <button type="button" className="learning-admin-copy" onClick={() => void copyCode(`Tên đăng nhập: ${temporaryCredential.username}\nMật khẩu tạm: ${temporaryCredential.password}`, 'temporary-credential')}><CopyIcon /><span>{copiedCode === 'temporary-credential' ? 'Đã sao chép' : 'Sao chép tài khoản và mật khẩu'}</span></button></> : null}</p>{temporaryCredential.teacherInvite && <p><span>Mã mời học sinh:</span> <code>{temporaryCredential.teacherInvite}</code> <button type="button" className="learning-admin-copy" onClick={() => void copyCode(temporaryCredential.teacherInvite!, 'temporary-invite')}><CopyIcon /><span>{copiedCode === 'temporary-invite' ? 'Đã sao chép' : 'Sao chép mã mời'}</span></button>{temporaryCredential.inviteExpiresAt ? <small> Hết hạn {formatDate(temporaryCredential.inviteExpiresAt)}.</small> : null}</p>}<button type="button" onClick={() => setTemporaryCredential(null)}>Đã lưu an toàn</button></section>}
      {inviteManagerTeacher && <TeacherInviteManager teacher={inviteManagerTeacher} refreshKey={inviteRefreshKey} onClose={() => setInviteManagerTeacher(null)} onCreate={() => void issueTeacherInvite(inviteManagerTeacher)} />}
      {notice && <p className="learning-admin-notice" role="status">{notice}<button type="button" onClick={() => setNotice(null)} aria-label="Đóng thông báo">×</button></p>}
      {error && <p className="management-inline-error" role="alert">{error}{overviewLoadFailed && <button type="button" onClick={() => void loadOverview()}>Thử lại</button>}</p>}

      {loading ? <div className="management-list-skeleton is-page" aria-label="Đang tải dữ liệu quản lý"><i /><i /><i /></div> : !overviewLoadFailed && <>
        {section === 'overview' && <>
          <section className="learning-admin-stats is-overview-stats" data-count={activeRole === 'admin' ? 5 : 4}>{activeRole === 'admin' ? <>
            <div><span>Giáo viên hoạt động</span><strong>{activeTeachers.length}</strong></div>
            <div><span>Học sinh hoạt động</span><strong>{activeStudents.length}</strong></div>
            <div><span>Lớp đang quản lý</span><strong>{managedClassroomCount}</strong></div>
            <div><span>Điểm luyện tập TB</span><strong>{formatScore10(averageScore10)}</strong></div>
            <div><span>Bài kiểm tra đã giao</span><strong>{deployedExamCount}</strong></div>
          </> : <>
            <div><span>Lớp đang quản lý</span><strong>{managedClassroomCount}</strong></div>
            <div><span>Học sinh đang quản lý</span><strong>{activeStudents.length}</strong></div>
            <div><span>Điểm luyện tập TB</span><strong>{formatScore10(averageScore10)}</strong></div>
            <div><span>Bài kiểm tra đã giao</span><strong>{deployedExamCount}</strong></div>
          </>}</section>
          <ManagementOverviewPanel role={activeRole} teachers={teachers} students={students} classrooms={managedClassrooms} pendingPracticalCount={overview?.pendingPracticalCount ?? 0} onViewStudent={(studentId) => void openStudentResults(studentId)} />
        </>}

        {section === 'classrooms' && <ClassroomManagementView role={activeRole} teachers={teachers} onViewStudent={(studentId) => void openStudentResults(studentId)} onDataChanged={loadOverview} />}
        {section === 'settings' && <ManagementSettingsView role={activeRole} />}
        {section === 'student-work' && <StudentWorkManagement role={activeRole} students={students} classrooms={workspaceClassrooms} initialTab={initialWorkTab} initialStudentId={initialWorkStudentId} initialSubmissionId={initialWorkSubmissionId} />}

        {section === 'teachers' && activeRole === 'admin' && !selectedTeacher && <>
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
            <header><span>Giáo viên</span><span>Tài khoản / liên hệ</span><span>Mã mời</span><span>Học sinh</span><span>Thao tác</span></header>
            {teacherPage.items.map((teacher) => <article key={teacher.id}><div data-label="Giáo viên"><span className="learning-admin-teacher-avatar" aria-hidden="true">{teacher.rawName.slice(0, 1)}</span><div><strong>{teacher.name}</strong><small className={teacher.status === 'archived' ? 'is-archived' : ''}>{accountStatusLabel(teacher.status)}</small>{teacher.archivedAt && <small>Lưu trữ từ {formatDate(teacher.archivedAt)}</small>}</div></div><div data-label="Tài khoản / liên hệ"><b>@{teacher.username}</b><small>{teacher.displayPhone ?? 'Chưa cập nhật số liên hệ'}</small>{teacher.mustChangePassword && teacher.status === 'active' && <small>Cần đổi mật khẩu</small>}</div><div className="learning-admin-code-cell" data-label="Mã mời">{teacher.status === 'active' ? <button type="button" className="learning-admin-copy" onClick={() => void issueTeacherInvite(teacher)}><KeyIcon /><span>Tạo mã mời</span></button> : <small>Đã lưu trữ</small>}</div><div data-label="Học sinh"><strong>{teacher.studentCount}</strong><small>{teacher.archivedStudentCount > 0 ? `${teacher.archivedStudentCount} đã lưu trữ` : 'đang hoạt động'}</small></div><div className="learning-admin-icon-actions" data-label="Thao tác"><ActionIconButton label="Xem học sinh" onClick={() => selectTeacher(teacher.id)}><StudentsIcon /></ActionIconButton>{teacher.status === 'active' && <ActionIconButton label="Chỉnh sửa thông tin" onClick={() => openTeacherEdit(teacher)}><EditIcon /></ActionIconButton>}<ActionMenu label={`Thao tác khác với ${teacher.name}`} items={teacher.status === 'archived' ? [{ id: 'restore', label: 'Khôi phục tài khoản', onAction: () => openLifecycleDialog({ kind: 'teacher-restore', teacher }) }] : [{ id: 'invite', label: 'Tạo mã mời học sinh', onAction: () => void issueTeacherInvite(teacher) }, { id: 'manage-invites', label: 'Quản lý mã mời', onAction: () => setInviteManagerTeacher(teacher) }, { id: 'reset', label: 'Reset mật khẩu', onAction: () => { setModalError(null); setResetTarget(teacher) } }, { id: 'archive', label: 'Lưu trữ giáo viên', tone: 'danger', onAction: () => openLifecycleDialog({ kind: 'teacher-archive', teacher }) }, { id: 'discard', label: 'Xóa tài khoản tạo nhầm', tone: 'danger', onAction: () => openLifecycleDialog({ kind: 'teacher-discard', teacher }) }]} /></div></article>)}
            {teacherPage.items.length === 0 && <p>{teachers.length === 0 ? 'Chưa có tài khoản giáo viên. Chọn “Thêm giáo viên mới” để bắt đầu.' : 'Không có giáo viên phù hợp với điều kiện tìm kiếm.'}</p>}
          </section>
          <ManagementPagination {...teacherPage} total={filteredTeachers.length} itemLabel="giáo viên" onPageChange={changeListPage} />
        </>}

        {section === 'teachers' && activeRole === 'admin' && selectedTeacher && <section className="learning-admin-teacher-detail-view">
          <header><button type="button" className="learning-admin-back" onClick={() => selectTeacher(null)}>← Danh sách giáo viên</button><div><span>Học sinh do giáo viên quản lý</span><h2>{selectedTeacher.name}</h2><p>@{selectedTeacher.username} · {selectedTeacher.displayPhone ?? 'Chưa có số liên hệ'} · {selectedTeacherStudents.length} học sinh</p></div><div className="learning-admin-teacher-code"><small>Mã mời học sinh</small><button type="button" className="learning-admin-copy" onClick={() => void issueTeacherInvite(selectedTeacher)}><KeyIcon /><span>Tạo mã mời 30 ngày</span></button><button type="button" onClick={() => setInviteManagerTeacher(selectedTeacher)}>Quản lý mã mời</button></div></header>
          <ManagementFilterBar kind="student" query={searchQuery} status={accountStatusFilter} teacherId="all" teachers={teachers} result={resultFilter} resultCount={filteredStudents.length} showTeacherFilter={false} onQueryChange={(value) => { setSearchQuery(value); resetListSelection() }} onStatusChange={(value) => { setAccountStatusFilter(value); resetListSelection() }} onTeacherChange={() => undefined} onResultChange={(value) => { setResultFilter(value); resetListSelection() }} onClear={clearListFilters} />
          <StudentTable students={studentPage.items} canEdit canTransfer onViewResults={(studentId) => void openStudentResults(studentId)} onEdit={openStudentEdit} onResetPassword={(student) => { setModalError(null); setResetTarget(student) }} onLifecycle={openLifecycleDialog} emptyMessage={selectedTeacherStudents.length === 0 ? `Chưa có học sinh đăng ký bằng mã của ${selectedTeacher.name}.` : 'Không có học sinh phù hợp với điều kiện tìm kiếm.'} />
          <ManagementPagination {...studentPage} total={filteredStudents.length} itemLabel="học sinh" onPageChange={changeListPage} />
        </section>}

        {section === 'students' && <StudentManagementWorkspace
          role={activeRole}
          initialView={initialStudentView}
          students={students}
          classrooms={workspaceClassrooms}
          onViewResults={(studentId) => void openStudentResults(studentId)}
          onEdit={(studentId) => {
            const student = students.find((item) => item.id === studentId)
            if (student) openStudentEdit(student)
          }}
          onTransferTeacher={activeRole === 'admin' ? (studentId) => {
            const student = students.find((item) => item.id === studentId)
            if (student) openLifecycleDialog({ kind: 'student-transfer', student })
          } : undefined}
          onResetPassword={(studentId) => {
            const student = students.find((item) => item.id === studentId)
            if (student) { setModalError(null); setResetTarget(student) }
          }}
          onDiscard={(studentId) => {
            const student = students.find((item) => item.id === studentId)
            if (student) openLifecycleDialog({ kind: 'student-discard', student })
          }}
          onArchive={(studentId) => {
            const student = students.find((item) => item.id === studentId)
            if (student) openLifecycleDialog({ kind: 'student-archive', student })
          }}
          onRestore={(studentId) => {
            const student = students.find((item) => item.id === studentId)
            if (student) openLifecycleDialog({ kind: 'student-restore', student })
          }}
          onPurge={activeRole === 'admin' ? (studentId) => {
            const student = students.find((item) => item.id === studentId)
            if (student) openLifecycleDialog({ kind: 'student-purge', student })
          } : undefined}
          onDataChanged={loadOverview}
        />}

        {section === 'exams' && <ExamManagementWorkspace
          role={activeRole}
          classrooms={workspaceClassrooms}
          teachers={teachers}
          onViewResults={(studentId) => void openStudentResults(studentId)}
        />}

        {section === 'practice' && <PracticeManagementWorkspace
          role={activeRole}
          classrooms={workspaceClassrooms}
          teachers={teachers}
          onViewResults={(studentId) => void openStudentResults(studentId)}
        />}

        {section === 'question-bank' && <ExercisesViewerPage embedded />}
      </>}

      <LearningRecordModal
        isOpen={Boolean(selectedStudentId)}
        title={details?.student.name ?? selectedStudent?.name ?? 'Kết quả học tập'}
        description={details?.student.teacherName
          ? `Giáo viên phụ trách: ${details.student.teacherName}. Kết quả hiển thị theo từng bài và từng lần luyện tập.`
          : 'Kết quả hiển thị theo từng bài và từng lần luyện tập.'}
        record={details?.learningRecord ?? null}
        managementProfile={details?.student ?? null}
        examAttempts={details?.examAttempts ?? []}
        work={details?.work ?? null}
        loading={detailsLoading}
        error={detailsError}
        onClose={closeStudentResults}
        onRetry={() => { if (selectedStudentId) void openStudentResults(selectedStudentId) }}
      />

      {accountDialog && <ManagementAccountDialog
        dialog={accountDialog}
        teacherForm={teacherForm}
        studentForm={studentForm}
        role={activeRole}
        activeTeachers={activeTeachers}
        classrooms={managedClassrooms}
        assignableAcademicYearId={overview?.registrationAcademicYearId ?? overview?.currentAcademicYearId ?? null}
        teacherPhoneIsValid={teacherPhoneIsValid}
        formValid={accountDialog.kind === 'teacher' ? teacherFormValid : studentFormValid}
        busy={submittingAccount}
        error={modalError}
        onTeacherFormChange={setTeacherForm}
        onStudentFormChange={setStudentForm}
        onClose={() => setAccountDialog(null)}
        onSubmit={(event) => void submitAccount(event)}
      />}

      {lifecycleDialog && <ManagementLifecycleDialog dialog={lifecycleDialog} activeTeachers={activeTeachers} classrooms={managedClassrooms} reason={lifecycleReason} replacementTeacherId={replacementTeacherId} restoreUsername={restoreUsername} purgeConfirmation={purgeConfirmation} deletionReview={deletionReview} deletionReviewLoading={deletionReviewLoading} busy={processingLifecycle} error={modalError} onReasonChange={setLifecycleReason} onReplacementChange={setReplacementTeacherId} onRestoreUsernameChange={setRestoreUsername} onPurgeConfirmationChange={setPurgeConfirmation} onClose={() => { if (!processingLifecycle) setLifecycleDialog(null) }} onSubmit={() => void submitLifecycleAction()} onArchiveSuggested={() => { if (lifecycleDialog.kind === 'student-discard') openLifecycleDialog({ kind: 'student-archive', student: lifecycleDialog.student }); else if (lifecycleDialog.kind === 'teacher-discard') openLifecycleDialog({ kind: 'teacher-archive', teacher: lifecycleDialog.teacher }) }} /> }

      {resetTarget && <ModalOverlay isOpen isDismissable className="learning-admin-modal-overlay" onOpenChange={(open) => { if (!open && !resettingPassword) setResetTarget(null) }}><Modal className="learning-admin-modal is-confirm"><Dialog aria-label="Xác nhận reset mật khẩu"><section className="learning-admin-confirm-dialog"><span className="learning-admin-confirm-icon"><KeyIcon /></span><h2>Reset mật khẩu?</h2><p>Hệ thống sẽ tạo mật khẩu tạm 6 số cho <b>{resetTarget.name}</b> (@{resetTarget.username}). Phiên đăng nhập cũ sẽ hết hiệu lực.</p>{modalError && <p className="learning-admin-modal-error" role="alert">{modalError}</p>}<footer><button type="button" className="is-secondary" disabled={resettingPassword} onClick={() => setResetTarget(null)}>Hủy</button><button type="button" disabled={resettingPassword} onClick={() => void confirmResetPassword()}>{resettingPassword ? 'Đang reset...' : 'Tạo mật khẩu mới'}</button></footer></section></Dialog></Modal></ModalOverlay>}
    </main>
  )
}
