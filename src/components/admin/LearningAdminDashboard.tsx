'use client'

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Button, Dialog, Menu, MenuItem, MenuTrigger, Modal, ModalOverlay, Popover } from 'react-aria-components'
import { LearningRecordModal } from '@/components/learning/StudentLearningRecordView'
import { ClassroomManagementView } from '@/components/management/ClassroomManagementView'
import { ExamManagementWorkspace } from '@/components/management/ExamManagementWorkspace'
import { ManagementSettingsView } from '@/components/management/ManagementSettingsView'
import { PracticeManagementWorkspace } from '@/components/management/PracticeManagementWorkspace'
import { StudentManagementWorkspace } from '@/components/management/StudentManagementWorkspace'
import { ExercisesViewerPage } from '@/components/geo-ai/educational/ExercisesViewerPage'
import type { ManagementSection } from '@/components/management/types'
import { normalizeVietnamMobileNumber } from '@/lib/vietnamPhone'
import { permanentDeletionAvailableAt } from '@/modules/identity/domain/accountLifecycle'
import type { StudentLearningRecord } from '@/modules/learning/domain/studentLearningRecord'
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
  archivedAt: number | null
  archiveReason: string | null
  mustChangePassword: boolean
  teacherTitle: 'thay' | 'co' | null
  teacherCode: string | null
  codeStatus: string
  phoneNumber: string | null
  displayPhone: string | null
  studentCount: number
  archivedStudentCount: number
  linkedStudentCount: number
}

type ManagedStudent = {
  id: string
  name: string
  username: string
  status: string
  archivedAt: number | null
  archiveReason: string | null
  mustChangePassword: boolean
  teacherId: string | null
  teacherName: string | null
  classroom: { id: string; name: string; gradeLevel: number | null; academicYearId: string; academicYearLabel: string | null } | null
  progress: Array<{ lessonKey: string; percent: number; lastActivityAt: number | null }>
  latestActivityAt: number | null
  completedQuizCount: number
  averageScore10: number | null
  bestScore10: number | null
  latestSubmissionAt: number | null
  completedExamCount: number
  examAverageScore10: number | null
  examBestScore10: number | null
  latestExamSubmissionAt: number | null
}

type ManagedClassroom = {
  id: string
  name: string
  gradeLevel: number | null
  status: string
  currentTeacherId: string | null
}

type ManagementOverview = {
  role: 'admin' | 'teacher'
  classrooms: ManagedClassroom[]
  deployedExamCount: number
  teachers: ManagedTeacher[]
  students: ManagedStudent[]
}

type StudentDetails = {
  student: { id: string; name: string; username: string; status: string; teacherName: string | null }
  learningRecord: StudentLearningRecord
  examAttempts: Array<{ id: string; examId: string; title: string; classroomName: string; score: number; total: number; createdAt: number; examStatus: string }>
}

type TemporaryCredential = {
  name: string
  username: string
  password?: string
  teacherCode?: string
  teacherInvite?: string
  inviteExpiresAt?: number
}
type AdminTab = 'teachers' | 'students'
type AccountDialog =
  | { kind: 'teacher'; mode: 'create' | 'edit'; teacherId?: string }
  | { kind: 'student'; mode: 'create' | 'edit'; studentId?: string }
type LifecycleDialog =
  | { kind: 'student-archive'; student: ManagedStudent }
  | { kind: 'student-restore'; student: ManagedStudent }
  | { kind: 'student-transfer'; student: ManagedStudent }
  | { kind: 'student-purge'; student: ManagedStudent }
  | { kind: 'teacher-archive'; teacher: ManagedTeacher }
  | { kind: 'teacher-restore'; teacher: ManagedTeacher }

const MANAGEMENT_PAGE_SIZE = 8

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
function CloseIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg> }
function SearchIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg> }
function MoreIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg> }
function TransferIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h13M14 5l3 3-3 3M20 16H7M10 13l-3 3 3 3" /></svg> }
function ArchiveIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16v13H4V7ZM3 4h18v3H3V4ZM9 11h6" /></svg> }
function RestoreIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8V4M5 4h4M5.5 4.5A8 8 0 1 1 4 14M9 12h6" /></svg> }
function DeleteIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5" /></svg> }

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
            <option value="archived">Đã lưu trữ</option>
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
          <div data-label="Học sinh"><strong>{student.name}</strong><small className={student.status === 'archived' ? 'is-archived' : ''}>{accountStatusLabel(student.status)}</small>{student.archivedAt && <small>Lưu trữ từ {formatDate(student.archivedAt)}</small>}</div>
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
              { id: 'archive', label: 'Lưu trữ tài khoản', tone: 'danger' as const, onAction: () => onLifecycle({ kind: 'student-archive', student }) },
            ]} />
          </div>
        </article>
      ))}
      {students.length === 0 && <p>{emptyMessage}</p>}
    </section>
  )
}

function AccountLifecycleModal({
  dialog,
  activeTeachers,
  reason,
  replacementTeacherId,
  purgeConfirmation,
  busy,
  error,
  onReasonChange,
  onReplacementChange,
  onPurgeConfirmationChange,
  onClose,
  onSubmit,
}: {
  dialog: LifecycleDialog
  activeTeachers: ManagedTeacher[]
  reason: string
  replacementTeacherId: string
  purgeConfirmation: string
  busy: boolean
  error: string | null
  onReasonChange: (value: string) => void
  onReplacementChange: (value: string) => void
  onPurgeConfirmationChange: (value: string) => void
  onClose: () => void
  onSubmit: () => void
}) {
  const isStudent = 'student' in dialog
  const account = isStudent ? dialog.student : dialog.teacher
  const isArchive = dialog.kind === 'student-archive' || dialog.kind === 'teacher-archive'
  const isRestore = dialog.kind === 'student-restore' || dialog.kind === 'teacher-restore'
  const isTransfer = dialog.kind === 'student-transfer'
  const isPurge = dialog.kind === 'student-purge'
  const linkedStudentCount = dialog.kind === 'teacher-archive'
    ? dialog.teacher.linkedStudentCount
    : 0
  const replacementTeachers = activeTeachers.filter((teacher) => teacher.id !== ('teacher' in dialog ? dialog.teacher.id : dialog.student.teacherId))
  const deletionAvailableAt = isPurge ? permanentDeletionAvailableAt(dialog.student.archivedAt) : null
  const deletionReady = deletionAvailableAt !== null && deletionAvailableAt <= Math.floor(Date.now() / 1000)
  const title = isTransfer
    ? 'Chuyển giáo viên phụ trách'
    : isPurge
      ? 'Xóa dữ liệu vĩnh viễn'
      : isRestore
        ? `Khôi phục ${isStudent ? 'học sinh' : 'giáo viên'}`
        : `Lưu trữ ${isStudent ? 'học sinh' : 'giáo viên'}`
  const submitLabel = busy
    ? 'Đang xử lý...'
    : isTransfer
      ? 'Xác nhận chuyển'
      : isPurge
        ? 'Xóa vĩnh viễn'
        : isRestore
          ? 'Khôi phục tài khoản'
          : 'Lưu trữ tài khoản'
  const canSubmit = !busy
    && (!isArchive || reason.trim().length >= 2)
    && (!isTransfer || (replacementTeacherId.length > 0 && reason.trim().length >= 2))
    && (dialog.kind !== 'teacher-archive' || replacementTeachers.length === 0 || replacementTeacherId.length > 0)
    && (!isPurge || (deletionReady && purgeConfirmation.toLowerCase() === dialog.student.username.toLowerCase()))

  return (
    <ModalOverlay isOpen isDismissable className="learning-admin-modal-overlay" onOpenChange={(open) => { if (!open && !busy) onClose() }}>
      <Modal className={`learning-admin-modal is-lifecycle ${isArchive || isPurge ? 'is-danger' : ''}`}>
        <Dialog aria-label={title}>
          <form onSubmit={(event) => { event.preventDefault(); onSubmit() }}>
            <header>
              <div><span>Vòng đời tài khoản</span><h2>{title}</h2><p><b>{account.name}</b> · @{account.username}</p></div>
              <Button className="learning-admin-modal-close" onPress={onClose} aria-label="Đóng"><CloseIcon /></Button>
            </header>
            <div className="learning-admin-lifecycle-body">
              <span className="learning-admin-lifecycle-icon">{isTransfer ? <TransferIcon /> : isRestore ? <RestoreIcon /> : isPurge ? <DeleteIcon /> : <ArchiveIcon />}</span>

              {dialog.kind === 'student-archive' && <><h3>Tạm ngừng tài khoản nhưng giữ nguyên kết quả học tập</h3><ul><li>Học sinh bị đăng xuất và không thể đăng nhập.</li><li>Quan hệ với các lớp hiện tại được gỡ bỏ.</li><li>Điểm, tiến trình và lịch sử luyện tập vẫn được bảo toàn.</li></ul></>}
              {dialog.kind === 'student-restore' && <><h3>Cho phép học sinh tiếp tục sử dụng tài khoản</h3><p>Tài khoản sẽ hoạt động lại dưới giáo viên phụ trách hiện tại. Các lớp cũ không tự động được thêm lại.</p></>}
              {dialog.kind === 'student-transfer' && <><h3>Giữ nguyên toàn bộ lịch sử học tập</h3><p>Giáo viên cũ mất quyền xem sau khi chuyển. Học sinh sẽ được gỡ khỏi những lớp không thuộc giáo viên mới.</p><label><span>Giáo viên hiện tại</span><input value={dialog.student.teacherName ?? 'Chưa gán giáo viên'} disabled /></label><label><span>Giáo viên tiếp nhận</span><select value={replacementTeacherId} onChange={(event) => onReplacementChange(event.target.value)}><option value="">Chọn giáo viên</option>{replacementTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name} · mã {teacher.teacherCode ?? '—'}</option>)}</select></label>{replacementTeachers.length === 0 && <p className="learning-admin-lifecycle-warning">Chưa có giáo viên đang hoạt động khác để tiếp nhận học sinh.</p>}</>}
              {dialog.kind === 'teacher-archive' && <><h3>Khóa đăng nhập và bàn giao phạm vi phụ trách</h3><p>Học sinh, lớp và bài giao được chuyển cho giáo viên tiếp nhận; lịch sử vận hành vẫn được giữ nguyên.</p><div className="learning-admin-impact-row"><span>Học sinh cần chuyển</span><strong>{linkedStudentCount}</strong></div><label><span>Giáo viên tiếp nhận</span><select value={replacementTeacherId} onChange={(event) => onReplacementChange(event.target.value)}><option value="">Chọn giáo viên</option>{replacementTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name} · mã {teacher.teacherCode ?? '—'}</option>)}</select></label>{replacementTeachers.length === 0 && <p className="learning-admin-lifecycle-warning">Nếu giáo viên còn học sinh hoặc lớp, cần tạo hay khôi phục một giáo viên khác trước khi lưu trữ.</p>}</>}
              {dialog.kind === 'teacher-restore' && <><h3>Mở lại tài khoản và mã giáo viên</h3><p>Giáo viên có thể đăng nhập và nhận học sinh mới. Lớp cũ vẫn ở trạng thái lưu trữ và học sinh đã chuyển không tự động quay lại.</p></>}
              {dialog.kind === 'student-purge' && <><h3>Thao tác này không thể hoàn tác</h3><p>Toàn bộ tiến trình, điểm, đáp án và lịch sử luyện tập của học sinh sẽ bị xóa khỏi hệ thống.</p><div className="learning-admin-impact-row"><span>Được phép xóa từ</span><strong>{formatDate(deletionAvailableAt)}</strong></div>{!deletionReady && <p className="learning-admin-lifecycle-warning">Tài khoản vẫn đang trong 30 ngày có thể khôi phục.</p>}<label><span>Nhập <b>{dialog.student.username}</b> để xác nhận</span><input value={purgeConfirmation} onChange={(event) => onPurgeConfirmationChange(event.target.value)} autoComplete="off" /></label></>}

              {(isArchive || isTransfer) && <label><span>Lý do thao tác</span><select value={reason} onChange={(event) => onReasonChange(event.target.value)}>{isTransfer ? <><option>Điều chỉnh giáo viên phụ trách</option><option>Thay đổi lớp học</option><option>Theo yêu cầu của giáo viên</option></> : <><option>Không còn thuộc phạm vi quản lý</option><option>Tài khoản tạo trùng</option><option>Theo yêu cầu của người dùng</option><option>Ngừng tham gia hệ thống</option></>}</select></label>}
            </div>
            {error && <p className="learning-admin-modal-error" role="alert">{error}</p>}
            <footer><button type="button" className="is-secondary" disabled={busy} onClick={onClose}>Hủy</button><button type="submit" className={isArchive || isPurge ? 'is-danger' : ''} disabled={!canSubmit}>{submitLabel}</button></footer>
          </form>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}

function OverviewClassFilter({ label, classrooms, includeUnassigned, value, onChange }: {
  label: string
  classrooms: ManagedClassroom[]
  includeUnassigned: boolean
  value: string
  onChange: (value: string) => void
}) {
  return <nav className="management-overview-class-filter" aria-label={label}>
    <button type="button" aria-pressed={value === 'all'} className={value === 'all' ? 'is-active' : ''} onClick={() => onChange('all')}>Tất cả</button>
    {classrooms.map((classroom) => <button type="button" key={classroom.id} aria-pressed={value === classroom.id} className={value === classroom.id ? 'is-active' : ''} onClick={() => onChange(classroom.id)}>{classroom.name}</button>)}
    {includeUnassigned && <button type="button" aria-pressed={value === 'unassigned'} className={value === 'unassigned' ? 'is-active' : ''} onClick={() => onChange('unassigned')}>Chưa xếp lớp</button>}
  </nav>
}

function OverviewAdminScopeFilter({
  label,
  teachers,
  classrooms,
  includeUnassigned,
  teacherId,
  classroomId,
  onTeacherChange,
  onClassroomChange,
}: {
  label: string
  teachers: ManagedTeacher[]
  classrooms: ManagedClassroom[]
  includeUnassigned: boolean
  teacherId: string
  classroomId: string
  onTeacherChange: (value: string) => void
  onClassroomChange: (value: string) => void
}) {
  const scopedClassrooms = teacherId === 'all'
    ? classrooms
    : classrooms.filter((classroom) => classroom.currentTeacherId === teacherId)

  return <div className="management-overview-scope-filter" aria-label={label}>
    <label>
      <span>Giáo viên</span>
      <select value={teacherId} onChange={(event) => onTeacherChange(event.target.value)}>
        <option value="all">Tất cả giáo viên</option>
        {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}
      </select>
    </label>
    <label>
      <span>Lớp</span>
      <select value={classroomId} onChange={(event) => onClassroomChange(event.target.value)}>
        <option value="all">Tất cả lớp</option>
        {scopedClassrooms.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name}</option>)}
        {includeUnassigned && <option value="unassigned">Chưa xếp lớp</option>}
      </select>
    </label>
  </div>
}

function ManagementOverviewPanel({ role, teachers, students, classrooms }: { role: 'admin' | 'teacher'; teachers: ManagedTeacher[]; students: ManagedStudent[]; classrooms: ManagedClassroom[] }) {
  const [supportTeacherId, setSupportTeacherId] = useState('all')
  const [supportClassroomId, setSupportClassroomId] = useState('all')
  const [activityTeacherId, setActivityTeacherId] = useState('all')
  const [activityClassroomId, setActivityClassroomId] = useState('all')
  const activeStudents = useMemo(() => students.filter((student) => student.status === 'active'), [students])
  const activeTeachers = useMemo(() => teachers.filter((teacher) => teacher.status === 'active' && teacher.codeStatus === 'active'), [teachers])
  const visibleClassrooms = useMemo(() => classrooms.filter((classroom) => classroom.status === 'active'), [classrooms])
  const supportClassrooms = useMemo(() => supportTeacherId === 'all'
    ? visibleClassrooms
    : visibleClassrooms.filter((classroom) => classroom.currentTeacherId === supportTeacherId), [supportTeacherId, visibleClassrooms])
  const activityClassrooms = useMemo(() => activityTeacherId === 'all'
    ? visibleClassrooms
    : visibleClassrooms.filter((classroom) => classroom.currentTeacherId === activityTeacherId), [activityTeacherId, visibleClassrooms])
  const supportHasUnassignedStudents = activeStudents.some((student) => !student.classroom && (supportTeacherId === 'all' || student.teacherId === supportTeacherId))
  const activityHasUnassignedStudents = activeStudents.some((student) => !student.classroom && (activityTeacherId === 'all' || student.teacherId === activityTeacherId))
  const activeTeacherIds = useMemo(() => new Set(activeTeachers.map((teacher) => teacher.id)), [activeTeachers])
  const supportClassroomIds = useMemo(() => new Set(supportClassrooms.map((classroom) => classroom.id)), [supportClassrooms])
  const activityClassroomIds = useMemo(() => new Set(activityClassrooms.map((classroom) => classroom.id)), [activityClassrooms])
  useEffect(() => {
    if (supportTeacherId !== 'all' && !activeTeacherIds.has(supportTeacherId)) setSupportTeacherId('all')
    if (activityTeacherId !== 'all' && !activeTeacherIds.has(activityTeacherId)) setActivityTeacherId('all')
    if (supportClassroomId !== 'all' && supportClassroomId !== 'unassigned' && !supportClassroomIds.has(supportClassroomId)) setSupportClassroomId('all')
    if (activityClassroomId !== 'all' && activityClassroomId !== 'unassigned' && !activityClassroomIds.has(activityClassroomId)) setActivityClassroomId('all')
  }, [activeTeacherIds, activityClassroomId, activityClassroomIds, activityTeacherId, supportClassroomId, supportClassroomIds, supportTeacherId])
  function belongsToScope(student: ManagedStudent, teacherId: string, classroomId: string) {
    if (teacherId !== 'all' && student.teacherId !== teacherId) return false
    if (classroomId === 'all') return true
    if (classroomId === 'unassigned') return !student.classroom
    return student.classroom?.id === classroomId
  }
  const sevenDaysAgo = Math.floor(Date.now() / 1000) - 7 * 24 * 60 * 60
  const recentlyActive = activeStudents
    .filter((student) => (student.latestActivityAt ?? 0) >= sevenDaysAgo && belongsToScope(student, activityTeacherId, activityClassroomId))
  const needsAttention = activeStudents
    .filter((student) => (student.averageScore10 !== null && student.averageScore10 < 5) || student.progress.length === 0)
    .filter((student) => belongsToScope(student, supportTeacherId, supportClassroomId))
    .sort((left, right) => (left.averageScore10 ?? -1) - (right.averageScore10 ?? -1))
    .slice(0, 10)
  const recentStudents = [...recentlyActive]
    .sort((left, right) => (right.latestActivityAt ?? 0) - (left.latestActivityAt ?? 0))
    .slice(0, 10)
  const teacherRows = activeTeachers.map((teacher) => {
    const managed = activeStudents.filter((student) => student.teacherId === teacher.id)
    const scored = managed.filter((student) => student.averageScore10 !== null)
    return {
      ...teacher,
      classroomCount: visibleClassrooms.filter((classroom) => classroom.currentTeacherId === teacher.id).length,
      average: scored.length ? scored.reduce((sum, student) => sum + (student.averageScore10 ?? 0), 0) / scored.length : null,
      completed: managed.reduce((sum, student) => sum + student.completedQuizCount, 0),
    }
  }).sort((left, right) => right.completed - left.completed).slice(0, 10)

  return (
    <div className="management-overview-layout">
      <section className="management-overview-focus">
        <header className={role === 'teacher' ? 'has-class-filter' : 'has-scope-filter'}><div><span>Cần quan tâm</span><h2>Học sinh cần được hỗ trợ</h2></div>{role === 'teacher' ? <OverviewClassFilter label="Lọc học sinh cần hỗ trợ theo lớp" classrooms={visibleClassrooms} includeUnassigned={supportHasUnassignedStudents} value={supportClassroomId} onChange={setSupportClassroomId} /> : <OverviewAdminScopeFilter label="Lọc học sinh cần hỗ trợ theo giáo viên và lớp" teachers={activeTeachers} classrooms={visibleClassrooms} includeUnassigned={supportHasUnassignedStudents} teacherId={supportTeacherId} classroomId={supportClassroomId} onTeacherChange={(value) => { setSupportTeacherId(value); setSupportClassroomId('all') }} onClassroomChange={setSupportClassroomId} />}</header>
        {needsAttention.map((student) => <article key={student.id}><span aria-hidden="true">{student.name.slice(0, 1)}</span><div><strong>{student.name}</strong><small>{role === 'teacher' ? student.classroom?.name ?? 'Chưa xếp lớp' : `${student.teacherName ?? 'Chưa có giáo viên'} · ${student.classroom?.name ?? 'Chưa xếp lớp'}`} · {student.progress.length === 0 ? 'chưa bắt đầu bài học' : `${progressAverage(student)}% tiến trình`}</small></div><b>{formatScore10(student.averageScore10)}</b></article>)}
        {needsAttention.length === 0 && <div className="management-overview-empty"><strong>Chưa có trường hợp cần ưu tiên</strong><p>Khi học sinh có điểm thấp hoặc chưa bắt đầu học, hệ thống sẽ đưa vào danh sách này.</p></div>}
      </section>
      <section className="management-overview-activity">
        <header className={role === 'teacher' ? 'has-class-filter' : 'has-scope-filter'}><div><span>7 ngày gần đây</span><h2>{recentlyActive.length} học sinh có hoạt động</h2></div>{role === 'teacher' ? <OverviewClassFilter label="Lọc hoạt động gần đây theo lớp" classrooms={visibleClassrooms} includeUnassigned={activityHasUnassignedStudents} value={activityClassroomId} onChange={setActivityClassroomId} /> : <OverviewAdminScopeFilter label="Lọc hoạt động gần đây theo giáo viên và lớp" teachers={activeTeachers} classrooms={visibleClassrooms} includeUnassigned={activityHasUnassignedStudents} teacherId={activityTeacherId} classroomId={activityClassroomId} onTeacherChange={(value) => { setActivityTeacherId(value); setActivityClassroomId('all') }} onClassroomChange={setActivityClassroomId} />}</header>
        {recentStudents.map((student) => <article key={student.id}><div><strong>{student.name}</strong><small>{role === 'admin' ? `${student.teacherName ?? 'Chưa có giáo viên'} · ` : ''}{student.classroom?.name ?? 'Chưa xếp lớp'} · {formatActivity(student.latestActivityAt)}</small></div><span>{student.completedQuizCount} đề</span><b>{progressAverage(student)}%</b></article>)}
        {recentStudents.length === 0 && <div className="management-overview-empty"><strong>Chưa ghi nhận hoạt động học</strong><p>Dữ liệu xuất hiện sau khi học sinh bắt đầu bài học hoặc luyện tập.</p></div>}
      </section>
      {role === 'admin' && <section className="management-overview-teachers">
        <header><div><span>Theo giáo viên</span><h2>Phạm vi đang quản lý</h2></div><a href="/management?section=teachers">Quản lý giáo viên</a></header>
        <div className="management-overview-table-head"><span>Giáo viên</span><span>Lớp</span><span>Học sinh</span><span>Lượt làm</span><span>Điểm TB</span></div>
        {teacherRows.map((teacher) => <article key={teacher.id}><strong>{teacher.name}</strong><span>{teacher.classroomCount}</span><span>{teacher.studentCount}</span><span>{teacher.completed}</span><b>{formatScore10(teacher.average)}</b></article>)}
        {teacherRows.length === 0 && <div className="management-overview-empty"><strong>Chưa có giáo viên đang hoạt động</strong><p>Tạo tài khoản giáo viên để bắt đầu tổ chức lớp học.</p></div>}
      </section>}
    </div>
  )
}

export function LearningAdminDashboard({ initialRole, section }: { initialRole: 'admin' | 'teacher'; section: ManagementSection }) {
  const activeTab: AdminTab = section === 'teachers' ? 'teachers' : 'students'
  const [overview, setOverview] = useState<ManagementOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [temporaryCredential, setTemporaryCredential] = useState<TemporaryCredential | null>(null)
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
  const [studentForm, setStudentForm] = useState({ name: '', username: '', teacherId: '' })
  const [lifecycleReason, setLifecycleReason] = useState('Không còn thuộc phạm vi quản lý')
  const [replacementTeacherId, setReplacementTeacherId] = useState('')
  const [purgeConfirmation, setPurgeConfirmation] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [accountStatusFilter, setAccountStatusFilter] = useState<ManagementAccountStatus>('active')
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
    setNotice(null)
    if (kind === 'teacher') {
      setTeacherForm({ teacherTitle: 'co', name: '', username: '', phoneNumber: '' })
      setAccountDialog({ kind: 'teacher', mode: 'create' })
    } else {
      setStudentForm({ name: '', username: '', teacherId: activeTeachers[0]?.id ?? '' })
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
    setStudentForm({ name: student.name, username: student.username, teacherId: student.teacherId ?? '' })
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
      const payload = isTeacher
        ? teacherForm
        : isCreate
          ? studentForm
          : { name: studentForm.name, username: studentForm.username }
      const response = await fetch(endpoint, { method: isCreate ? 'POST' : 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa lưu được thông tin tài khoản.')
      if (isCreate) {
        const created = isTeacher ? data.teacher : data.student
        setTemporaryCredential({
          name: created.name,
          username: created.username,
          password: data.temporaryPassword,
          teacherCode: isTeacher ? created.teacherCode : undefined,
          teacherInvite: isTeacher ? data.teacherInvite?.token : undefined,
          inviteExpiresAt: isTeacher ? data.teacherInvite?.expiresAt : undefined,
        })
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

  async function issueTeacherInvite(teacher: ManagedTeacher) {
    setModalError(null)
    try {
      const response = await fetch(`/api/management/teachers/${teacher.id}/invites`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expiryDays: 30, maxUses: 100 }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tạo được mã mời.')
      setTemporaryCredential({
        name: teacher.name,
        username: teacher.username,
        teacherInvite: data.invite?.token,
        inviteExpiresAt: data.invite?.expiresAt,
      })
    } catch (reason) {
      setModalError(reason instanceof Error ? reason.message : 'Chưa tạo được mã mời.')
    }
  }

  function openLifecycleDialog(dialog: LifecycleDialog) {
    setModalError(null)
    setNotice(null)
    setLifecycleReason(dialog.kind.includes('archive') ? 'Không còn thuộc phạm vi quản lý' : 'Điều chỉnh giáo viên phụ trách')
    setPurgeConfirmation('')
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
      let endpoint = ''
      let method = 'POST'
      let body: Record<string, unknown> | undefined
      let successMessage = ''

      if (lifecycleDialog.kind === 'student-archive') {
        endpoint = `/api/management/students/${lifecycleDialog.student.id}/archive`
        body = { reason: lifecycleReason }
        successMessage = `Đã lưu trữ tài khoản của ${lifecycleDialog.student.name}.`
      } else if (lifecycleDialog.kind === 'student-restore') {
        endpoint = `/api/management/students/${lifecycleDialog.student.id}/restore`
        successMessage = `Đã khôi phục tài khoản của ${lifecycleDialog.student.name}.`
      } else if (lifecycleDialog.kind === 'student-transfer') {
        endpoint = `/api/management/students/${lifecycleDialog.student.id}/transfer`
        body = { newTeacherId: replacementTeacherId, reason: lifecycleReason }
        successMessage = `Đã chuyển ${lifecycleDialog.student.name} sang giáo viên mới.`
      } else if (lifecycleDialog.kind === 'student-purge') {
        endpoint = `/api/management/students/${lifecycleDialog.student.id}`
        method = 'DELETE'
        body = { confirmation: purgeConfirmation }
        successMessage = `Đã xóa vĩnh viễn dữ liệu của ${lifecycleDialog.student.name}.`
      } else if (lifecycleDialog.kind === 'teacher-archive') {
        endpoint = `/api/management/teachers/${lifecycleDialog.teacher.id}/archive`
        body = {
          reason: lifecycleReason,
          replacementTeacherId: replacementTeacherId || null,
        }
        successMessage = `Đã lưu trữ tài khoản của ${lifecycleDialog.teacher.name}.`
      } else {
        endpoint = `/api/management/teachers/${lifecycleDialog.teacher.id}/restore`
        successMessage = `Đã khôi phục tài khoản của ${lifecycleDialog.teacher.name}.`
      }

      const response = await fetch(endpoint, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa hoàn tất được thao tác tài khoản.')
      setLifecycleDialog(null)
      setSelectedTeacherId(null)
      setNotice(successMessage)
      await loadOverview()
    } catch (reason) {
      setModalError(reason instanceof Error ? reason.message : 'Chưa hoàn tất được thao tác tài khoản.')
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
      const response = await fetch(`/api/management/students/${studentId}`, { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Không tải được chi tiết học sinh.')
      setDetails(data.details)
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
  const totalCompletedQuizzes = activeStudents.reduce((sum, student) => sum + student.completedQuizCount, 0)
  const editingTeacher = accountDialog?.kind === 'teacher' && accountDialog.mode === 'edit'
  const editingStudent = accountDialog?.kind === 'student' && accountDialog.mode === 'edit'
  const teacherPhoneIsValid = Boolean(normalizeVietnamMobileNumber(teacherForm.phoneNumber))
  const teacherFormValid = teacherForm.name.trim().length >= 2 && teacherForm.username.trim().length >= 3 && teacherPhoneIsValid
  const studentFormValid = studentForm.name.trim().length >= 2 && studentForm.username.trim().length >= 3 && (editingStudent || Boolean(studentForm.teacherId))
  const sectionCopy: Record<ManagementSection, { eyebrow: string; title: string; description: string }> = {
    overview: { eyebrow: activeRole === 'admin' ? 'Quản trị hệ thống' : 'Không gian giáo viên', title: 'Tổng quan vận hành', description: 'Theo dõi nhịp học và những việc cần ưu tiên.' },
    classrooms: { eyebrow: 'Tổ chức học tập', title: 'Lớp học', description: 'Quản lý lớp theo năm học, khối và giáo viên phụ trách.' },
    teachers: { eyebrow: 'Đội ngũ giảng dạy', title: 'Giáo viên', description: 'Tài khoản, mã đăng ký và phạm vi học sinh phụ trách.' },
    students: { eyebrow: 'Người học', title: activeRole === 'teacher' ? 'Học sinh của tôi' : 'Học sinh', description: 'Theo dõi theo danh sách, lớp, chủ đề, luyện tập và từng bài kiểm tra.' },
    exams: { eyebrow: 'Đánh giá theo lớp', title: 'Bài kiểm tra', description: 'Tạo đề, theo dõi tiến độ và công bố kết quả trên các lớp.' },
    practice: { eyebrow: 'Tự học có định hướng', title: 'Tự luyện', description: 'Theo dõi lượt làm, kết quả và những học sinh cần hỗ trợ.' },
    'question-bank': { eyebrow: 'Nội dung dùng chung', title: 'Kho đề', description: 'Quản lý câu hỏi theo hình khối, kỹ năng, mức độ và dạng câu.' },
    settings: { eyebrow: 'Thiết lập vận hành', title: 'Năm học', description: 'Quản lý chu kỳ năm học và thời gian mở đăng ký.' },
  }
  const currentCopy = sectionCopy[section]

  return (
    <main id="main-content" className={`learning-admin-shell ${section === 'overview' ? 'is-overview' : ''} ${section === 'overview' && activeRole === 'teacher' ? 'is-teacher-overview' : ''}`}>
      {!['classrooms', 'settings'].includes(section) && <header className={`management-section-heading learning-admin-page-heading ${section === 'overview' ? 'is-overview' : ''} ${section === 'overview' && activeRole === 'teacher' ? 'is-teacher-overview' : ''}`}><div><span>{currentCopy.eyebrow}</span><h1>{currentCopy.title}</h1>{section !== 'overview' && <p>{currentCopy.description}</p>}</div>{section === 'overview' && activeRole === 'teacher' && teachers[0] && <aside className="management-overview-teacher-code" aria-label="Mã mời học sinh"><span>Mã mời học sinh</span><button type="button" onClick={() => void issueTeacherInvite(teachers[0]!)}>Tạo mã mời 30 ngày</button></aside>}{activeRole === 'admin' && (section === 'teachers' || section === 'students') && <button type="button" disabled={section === 'students' && activeTeachers.length === 0} onClick={() => openCreateDialog(section === 'teachers' ? 'teacher' : 'student')}><PlusIcon />{section === 'teachers' ? 'Thêm giáo viên' : 'Thêm học sinh'}</button>}</header>}

      {temporaryCredential && <section className="learning-admin-temp-password" role="alert"><div><span>Thông tin chỉ hiển thị một lần của {temporaryCredential.name}</span>{temporaryCredential.password && <strong>{temporaryCredential.password}</strong>}</div><p>Tên đăng nhập: <b>@{temporaryCredential.username}</b>{temporaryCredential.password ? <>. Mật khẩu hết hạn sau 24 giờ và phải đổi ở lần đăng nhập đầu tiên.</> : null}</p>{temporaryCredential.teacherInvite && <p><span>Mã mời học sinh:</span> <code>{temporaryCredential.teacherInvite}</code> <button type="button" className="learning-admin-copy" onClick={() => void copyCode(temporaryCredential.teacherInvite!, 'temporary-invite')}><CopyIcon /><span>{copiedCode === 'temporary-invite' ? 'Đã sao chép' : 'Sao chép mã mời'}</span></button>{temporaryCredential.inviteExpiresAt ? <small> Hết hạn {formatDate(temporaryCredential.inviteExpiresAt)}.</small> : null}</p>}<button type="button" onClick={() => setTemporaryCredential(null)}>Đã lưu an toàn</button></section>}
      {notice && <p className="learning-admin-notice" role="status">{notice}<button type="button" onClick={() => setNotice(null)} aria-label="Đóng thông báo">×</button></p>}
      {error && <p className="learning-admin-error" role="alert">{error}</p>}

      {loading ? <div className="management-list-skeleton is-page" aria-label="Đang tải dữ liệu quản lý"><i /><i /><i /></div> : <>
        {section === 'overview' && <>
          <section className="learning-admin-stats is-overview-stats" data-count={activeRole === 'admin' ? 5 : 4}>{activeRole === 'admin' ? <><div><span>Giáo viên đang hoạt động</span><strong>{activeTeachers.length}</strong><small>{teachers.length - activeTeachers.length} tài khoản đã lưu trữ</small></div><div><span>Học sinh đang hoạt động</span><strong>{activeStudents.length}</strong><small>{students.length - activeStudents.length} tài khoản đã lưu trữ</small></div><div><span>Lớp đang quản lý</span><strong>{managedClassroomCount}</strong><small>Không tính lớp đã lưu trữ</small></div><div><span>Điểm luyện tập trung bình</span><strong>{formatScore10(averageScore10)}</strong><small>{totalCompletedQuizzes} đề đã hoàn thành</small></div><div><span>Bài kiểm tra đã triển khai</span><strong>{deployedExamCount}</strong><small>Không tính đề đã hủy hoặc lưu trữ</small></div></> : <><div><span>Số lớp quản lý</span><strong>{managedClassroomCount}</strong><small>Không tính lớp đã lưu trữ</small></div><div><span>Tổng số học sinh quản lý</span><strong>{activeStudents.length}</strong><small>{students.length - activeStudents.length} tài khoản đã lưu trữ</small></div><div><span>Điểm luyện tập trung bình</span><strong>{formatScore10(averageScore10)}</strong><small>Lần làm gần nhất của mỗi đề</small></div><div><span>Bài kiểm tra đã triển khai</span><strong>{deployedExamCount}</strong><small>Không tính đề đã hủy hoặc lưu trữ</small></div></>}</section>
          <ManagementOverviewPanel role={activeRole} teachers={teachers} students={students} classrooms={managedClassrooms} />
        </>}

        {section === 'classrooms' && <ClassroomManagementView role={activeRole} teachers={teachers} onViewStudent={(studentId) => void openStudentResults(studentId)} />}
        {section === 'settings' && <ManagementSettingsView role={activeRole} />}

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
            {teacherPage.items.map((teacher) => <article key={teacher.id}><div data-label="Giáo viên"><span className="learning-admin-teacher-avatar" aria-hidden="true">{teacher.rawName.slice(0, 1)}</span><div><strong>{teacher.name}</strong><small className={teacher.status === 'archived' ? 'is-archived' : ''}>{accountStatusLabel(teacher.status)}</small>{teacher.archivedAt && <small>Lưu trữ từ {formatDate(teacher.archivedAt)}</small>}</div></div><div data-label="Tài khoản / liên hệ"><b>@{teacher.username}</b><small>{teacher.displayPhone ?? 'Chưa cập nhật số liên hệ'}</small>{teacher.mustChangePassword && teacher.status === 'active' && <small>Cần đổi mật khẩu</small>}</div><div className="learning-admin-code-cell" data-label="Mã mời">{teacher.status === 'active' ? <button type="button" className="learning-admin-copy" onClick={() => void issueTeacherInvite(teacher)}><KeyIcon /><span>Tạo mã mời</span></button> : <small>Đã lưu trữ</small>}</div><div data-label="Học sinh"><strong>{teacher.studentCount}</strong><small>{teacher.archivedStudentCount > 0 ? `${teacher.archivedStudentCount} đã lưu trữ` : 'đang hoạt động'}</small></div><div className="learning-admin-icon-actions" data-label="Thao tác"><ActionIconButton label="Xem học sinh" onClick={() => selectTeacher(teacher.id)}><StudentsIcon /></ActionIconButton>{teacher.status === 'active' && <ActionIconButton label="Chỉnh sửa thông tin" onClick={() => openTeacherEdit(teacher)}><EditIcon /></ActionIconButton>}<ActionMenu label={`Thao tác khác với ${teacher.name}`} items={teacher.status === 'archived' ? [{ id: 'restore', label: 'Khôi phục tài khoản', onAction: () => openLifecycleDialog({ kind: 'teacher-restore', teacher }) }] : [{ id: 'invite', label: 'Tạo mã mời học sinh', onAction: () => void issueTeacherInvite(teacher) }, { id: 'reset', label: 'Reset mật khẩu', onAction: () => { setModalError(null); setResetTarget(teacher) } }, { id: 'archive', label: 'Lưu trữ giáo viên', tone: 'danger', onAction: () => openLifecycleDialog({ kind: 'teacher-archive', teacher }) }]} /></div></article>)}
            {teacherPage.items.length === 0 && <p>{teachers.length === 0 ? 'Chưa có tài khoản giáo viên. Chọn “Thêm giáo viên mới” để bắt đầu.' : 'Không có giáo viên phù hợp với điều kiện tìm kiếm.'}</p>}
          </section>
          <ManagementPagination {...teacherPage} total={filteredTeachers.length} itemLabel="giáo viên" onPageChange={changeListPage} />
        </>}

        {section === 'teachers' && activeRole === 'admin' && selectedTeacher && <section className="learning-admin-teacher-detail-view">
          <header><button type="button" className="learning-admin-back" onClick={() => selectTeacher(null)}>← Danh sách giáo viên</button><div><span>Học sinh do giáo viên quản lý</span><h2>{selectedTeacher.name}</h2><p>@{selectedTeacher.username} · {selectedTeacher.displayPhone ?? 'Chưa có số liên hệ'} · {selectedTeacherStudents.length} học sinh</p></div><div className="learning-admin-teacher-code"><small>Mã mời học sinh</small><button type="button" className="learning-admin-copy" onClick={() => void issueTeacherInvite(selectedTeacher)}><KeyIcon /><span>Tạo mã mời 30 ngày</span></button></div></header>
          <ManagementFilterBar kind="student" query={searchQuery} status={accountStatusFilter} teacherId="all" teachers={teachers} result={resultFilter} resultCount={filteredStudents.length} showTeacherFilter={false} onQueryChange={(value) => { setSearchQuery(value); resetListSelection() }} onStatusChange={(value) => { setAccountStatusFilter(value); resetListSelection() }} onTeacherChange={() => undefined} onResultChange={(value) => { setResultFilter(value); resetListSelection() }} onClear={clearListFilters} />
          <StudentTable students={studentPage.items} canEdit canTransfer onViewResults={(studentId) => void openStudentResults(studentId)} onEdit={openStudentEdit} onResetPassword={(student) => { setModalError(null); setResetTarget(student) }} onLifecycle={openLifecycleDialog} emptyMessage={selectedTeacherStudents.length === 0 ? `Chưa có học sinh đăng ký bằng mã của ${selectedTeacher.name}.` : 'Không có học sinh phù hợp với điều kiện tìm kiếm.'} />
          <ManagementPagination {...studentPage} total={filteredStudents.length} itemLabel="học sinh" onPageChange={changeListPage} />
        </section>}

        {section === 'students' && <StudentManagementWorkspace
          role={activeRole}
          students={students}
          classrooms={workspaceClassrooms}
          onViewResults={(studentId) => void openStudentResults(studentId)}
          onEdit={activeRole === 'admin' ? (studentId) => {
            const student = students.find((item) => item.id === studentId)
            if (student) openStudentEdit(student)
          } : undefined}
          onTransferTeacher={activeRole === 'admin' ? (studentId) => {
            const student = students.find((item) => item.id === studentId)
            if (student) openLifecycleDialog({ kind: 'student-transfer', student })
          } : undefined}
          onResetPassword={(studentId) => {
            const student = students.find((item) => item.id === studentId)
            if (student) { setModalError(null); setResetTarget(student) }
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
        loading={detailsLoading}
        error={detailsError}
        onClose={closeStudentResults}
        onRetry={() => { if (selectedStudentId) void openStudentResults(selectedStudentId) }}
      />

      {accountDialog && <ModalOverlay isOpen isDismissable className="learning-admin-modal-overlay" onOpenChange={(open) => { if (!open && !submittingAccount) setAccountDialog(null) }}><Modal className="learning-admin-modal"><Dialog aria-label={accountDialog.kind === 'teacher' ? editingTeacher ? 'Chỉnh sửa giáo viên' : 'Thêm giáo viên mới' : editingStudent ? 'Chỉnh sửa học sinh' : 'Thêm học sinh mới'}><form onSubmit={(event) => void submitAccount(event)}><header><div><span>{accountDialog.mode === 'create' ? 'Tạo tài khoản' : 'Cập nhật tài khoản'}</span><h2>{accountDialog.kind === 'teacher' ? editingTeacher ? 'Chỉnh sửa giáo viên' : 'Thêm giáo viên mới' : editingStudent ? 'Chỉnh sửa học sinh' : 'Thêm học sinh mới'}</h2><p>{accountDialog.kind === 'teacher' ? accountDialog.mode === 'create' ? 'Hệ thống tạo mật khẩu tạm 6 số và mã mời học sinh có thời hạn.' : 'Tài khoản được giữ nguyên; mã mời được tạo riêng khi cần.' : accountDialog.mode === 'create' ? 'Hệ thống tạo mật khẩu tạm 6 số và gán giáo viên phụ trách.' : 'Thay đổi họ tên hoặc tên đăng nhập. Chuyển giáo viên dùng thao tác riêng để bảo toàn phân quyền.'}</p></div><Button className="learning-admin-modal-close" onPress={() => setAccountDialog(null)} aria-label="Đóng"><CloseIcon /></Button></header><div className="learning-admin-modal-fields">{accountDialog.kind === 'teacher' ? <><label className="is-compact"><span>Xưng hô</span><select value={teacherForm.teacherTitle} onChange={(event) => setTeacherForm((current) => ({ ...current, teacherTitle: event.target.value as 'thay' | 'co' }))}><option value="co">Cô</option><option value="thay">Thầy</option></select></label><label><span>Họ và tên</span><input value={teacherForm.name} onChange={(event) => setTeacherForm((current) => ({ ...current, name: event.target.value }))} placeholder="Ví dụ: Phan Thị Mai" autoComplete="name" /></label><label><span>Tên đăng nhập</span><input value={teacherForm.username} onChange={(event) => setTeacherForm((current) => ({ ...current, username: event.target.value.toLowerCase() }))} placeholder="Ví dụ: mai.hinhhoc" autoCapitalize="none" autoComplete="off" /></label><label><span>Số điện thoại</span><input value={teacherForm.phoneNumber} onChange={(event) => setTeacherForm((current) => ({ ...current, phoneNumber: event.target.value }))} placeholder="Ví dụ: 0901 234 567" inputMode="tel" autoComplete="tel" aria-invalid={teacherForm.phoneNumber.length > 0 && !teacherPhoneIsValid} /><small>Học sinh sẽ dùng số này để gọi hoặc nhắn Zalo.</small></label></> : <><label><span>Họ và tên</span><input value={studentForm.name} onChange={(event) => setStudentForm((current) => ({ ...current, name: event.target.value }))} placeholder="Ví dụ: Nguyễn Minh Anh" autoComplete="name" /></label><label><span>Tên đăng nhập</span><input value={studentForm.username} onChange={(event) => setStudentForm((current) => ({ ...current, username: event.target.value.toLowerCase() }))} placeholder="Ví dụ: minhanh.7a" autoCapitalize="none" autoComplete="off" /></label>{!editingStudent && <label><span>Giáo viên phụ trách</span><select value={studentForm.teacherId} onChange={(event) => setStudentForm((current) => ({ ...current, teacherId: event.target.value }))}><option value="">Chọn giáo viên</option>{activeTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select><small>Học sinh sẽ xuất hiện trong danh sách quản lý của giáo viên này.</small></label>}</>}</div>{modalError && <p className="learning-admin-modal-error" role="alert">{modalError}</p>}<footer><button type="button" className="is-secondary" disabled={submittingAccount} onClick={() => setAccountDialog(null)}>Hủy</button><button type="submit" disabled={submittingAccount || (accountDialog.kind === 'teacher' ? !teacherFormValid : !studentFormValid)}>{submittingAccount ? 'Đang lưu...' : accountDialog.mode === 'create' ? 'Tạo tài khoản' : 'Lưu thay đổi'}</button></footer></form></Dialog></Modal></ModalOverlay>}

      {lifecycleDialog && <AccountLifecycleModal dialog={lifecycleDialog} activeTeachers={activeTeachers} reason={lifecycleReason} replacementTeacherId={replacementTeacherId} purgeConfirmation={purgeConfirmation} busy={processingLifecycle} error={modalError} onReasonChange={setLifecycleReason} onReplacementChange={setReplacementTeacherId} onPurgeConfirmationChange={setPurgeConfirmation} onClose={() => { if (!processingLifecycle) setLifecycleDialog(null) }} onSubmit={() => void submitLifecycleAction()} />}

      {resetTarget && <ModalOverlay isOpen isDismissable className="learning-admin-modal-overlay" onOpenChange={(open) => { if (!open && !resettingPassword) setResetTarget(null) }}><Modal className="learning-admin-modal is-confirm"><Dialog aria-label="Xác nhận reset mật khẩu"><section className="learning-admin-confirm-dialog"><span className="learning-admin-confirm-icon"><KeyIcon /></span><h2>Reset mật khẩu?</h2><p>Hệ thống sẽ tạo mật khẩu tạm 6 số cho <b>{resetTarget.name}</b> (@{resetTarget.username}). Phiên đăng nhập cũ sẽ hết hiệu lực.</p>{modalError && <p className="learning-admin-modal-error" role="alert">{modalError}</p>}<footer><button type="button" className="is-secondary" disabled={resettingPassword} onClick={() => setResetTarget(null)}>Hủy</button><button type="button" disabled={resettingPassword} onClick={() => void confirmResetPassword()}>{resettingPassword ? 'Đang reset...' : 'Tạo mật khẩu mới'}</button></footer></section></Dialog></Modal></ModalOverlay>}
    </main>
  )
}
