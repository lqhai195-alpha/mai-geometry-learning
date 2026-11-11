'use client'

import { Button, Dialog, Modal, ModalOverlay } from 'react-aria-components'
import { permanentDeletionAvailableAt } from '@/modules/identity/domain/accountLifecycle'
import type { DeletionReview } from './managementApi'
import type { ManagedClassroom, ManagedStudent, ManagedTeacher } from './managementModels'

export type LifecycleDialog =
  | { kind: 'student-discard'; student: ManagedStudent }
  | { kind: 'student-archive'; student: ManagedStudent }
  | { kind: 'student-restore'; student: ManagedStudent }
  | { kind: 'student-transfer'; student: ManagedStudent }
  | { kind: 'student-purge'; student: ManagedStudent }
  | { kind: 'teacher-archive'; teacher: ManagedTeacher }
  | { kind: 'teacher-restore'; teacher: ManagedTeacher }
  | { kind: 'teacher-discard'; teacher: ManagedTeacher }


function formatDate(timestamp: number | null) {
  if (!timestamp) return '—'
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium' }).format(new Date(timestamp * 1000))
}

function CloseIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg> }
function TransferIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h13M14 5l3 3-3 3M20 16H7M10 13l-3 3 3 3" /></svg> }
function ArchiveIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16v13H4V7ZM3 4h18v3H3V4ZM9 11h6" /></svg> }
function RestoreIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8V4M5 4h4M5.5 4.5A8 8 0 1 1 4 14M9 12h6" /></svg> }
function DeleteIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5" /></svg> }

export function ManagementLifecycleDialog({
  dialog,
  activeTeachers,
  classrooms,
  reason,
  replacementTeacherId,
  restoreUsername,
  purgeConfirmation,
  deletionReview,
  deletionReviewLoading,
  busy,
  error,
  onReasonChange,
  onReplacementChange,
  onRestoreUsernameChange,
  onPurgeConfirmationChange,
  onClose,
  onSubmit,
  onArchiveSuggested,
}: {
  dialog: LifecycleDialog
  activeTeachers: ManagedTeacher[]
  classrooms: ManagedClassroom[]
  reason: string
  replacementTeacherId: string
  restoreUsername: string
  purgeConfirmation: string
  deletionReview: DeletionReview | null
  deletionReviewLoading: boolean
  busy: boolean
  error: string | null
  onReasonChange: (value: string) => void
  onReplacementChange: (value: string) => void
  onRestoreUsernameChange: (value: string) => void
  onPurgeConfirmationChange: (value: string) => void
  onClose: () => void
  onSubmit: () => void
  onArchiveSuggested: () => void
}) {
  const isStudent = 'student' in dialog
  const account = isStudent ? dialog.student : dialog.teacher
  const isArchive = dialog.kind === 'student-archive' || dialog.kind === 'teacher-archive'
  const isRestore = dialog.kind === 'student-restore' || dialog.kind === 'teacher-restore'
  const isTransfer = dialog.kind === 'student-transfer'
  const isPurge = dialog.kind === 'student-purge'
  const isDiscard = dialog.kind === 'student-discard' || dialog.kind === 'teacher-discard'
  const linkedStudentCount = dialog.kind === 'teacher-archive'
    ? dialog.teacher.linkedStudentCount
    : 0
  const ownedClassroomCount = dialog.kind === 'teacher-archive'
    ? classrooms.filter((classroom) => classroom.currentTeacherId === dialog.teacher.id && ['planning', 'active', 'closed'].includes(classroom.status)).length
    : 0
  const replacementTeachers = activeTeachers.filter((teacher) => teacher.id !== ('teacher' in dialog ? dialog.teacher.id : dialog.student.teacherId))
  const deletionAvailableAt = isPurge ? permanentDeletionAvailableAt(dialog.student.archivedAt) : null
  const deletionReady = deletionAvailableAt !== null && deletionAvailableAt <= Math.floor(Date.now() / 1000)
  const title = isTransfer
    ? 'Chuyển giáo viên phụ trách'
    : isDiscard
      ? 'Xóa tài khoản tạo nhầm'
    : isPurge
      ? 'Xóa dữ liệu vĩnh viễn'
      : isRestore
        ? `Khôi phục ${isStudent ? 'học sinh' : 'giáo viên'}`
        : isStudent ? 'Ngừng sử dụng tài khoản học sinh' : 'Lưu trữ giáo viên'
  const submitLabel = busy
    ? 'Đang xử lý...'
    : isTransfer
      ? 'Xác nhận chuyển'
      : isDiscard
        ? 'Xóa tài khoản'
      : isPurge
        ? 'Xóa vĩnh viễn'
        : isRestore
          ? 'Khôi phục tài khoản'
          : isStudent ? 'Ngừng sử dụng' : 'Lưu trữ tài khoản'
  const canSubmit = !busy
    && (!isArchive || reason.trim().length >= 2)
    && (!isTransfer || (replacementTeacherId.length > 0 && reason.trim().length >= 2))
    && (dialog.kind !== 'teacher-archive' || ((linkedStudentCount === 0 && ownedClassroomCount === 0) || replacementTeacherId.length > 0))
    && (!isPurge || (deletionReady && purgeConfirmation.toLowerCase() === dialog.student.username.toLowerCase()))
    && (!isDiscard || (deletionReview?.canDelete === true && purgeConfirmation.toLowerCase() === account.username.toLowerCase()))
    && (dialog.kind !== 'student-restore' || /^[a-z0-9._-]{3,32}$/.test(restoreUsername.trim().toLowerCase()))

  return (
    <ModalOverlay isOpen isDismissable className="learning-admin-modal-overlay" onOpenChange={(open) => { if (!open && !busy) onClose() }}>
      <Modal className={`learning-admin-modal is-lifecycle ${isArchive || isPurge || isDiscard ? 'is-danger' : ''}`}>
        <Dialog aria-label={title}>
          <form onSubmit={(event) => { event.preventDefault(); onSubmit() }}>
            <header>
              <div><span>Vòng đời tài khoản</span><h2>{title}</h2><p><b>{account.name}</b> · @{account.username}</p></div>
              <Button className="learning-admin-modal-close" onPress={onClose} aria-label="Đóng"><CloseIcon /></Button>
            </header>
            <div className="learning-admin-lifecycle-body">
              <span className="learning-admin-lifecycle-icon">{isTransfer ? <TransferIcon /> : isRestore ? <RestoreIcon /> : isPurge || isDiscard ? <DeleteIcon /> : <ArchiveIcon />}</span>

              {dialog.kind === 'student-archive' && <><h3>Ngừng sử dụng tài khoản, giữ nguyên hồ sơ học tập</h3><ul><li>Học sinh bị đăng xuất và không thể đăng nhập.</li><li>Quan hệ với các lớp hiện tại được gỡ bỏ.</li><li>Điểm, tiến trình và lịch sử luyện tập vẫn được bảo toàn.</li><li>Tên đăng nhập được giải phóng để có thể tạo học sinh mới.</li></ul></>}
              {dialog.kind === 'student-restore' && <><h3>Cho phép học sinh tiếp tục sử dụng tài khoản</h3><p>Nếu tên đăng nhập cũ đã được dùng lại, hãy chọn tên mới. Hồ sơ và kết quả cũ vẫn thuộc học sinh này; các lớp cũ không tự động được thêm lại.</p><label><span>Tên đăng nhập khi khôi phục</span><input value={restoreUsername} onChange={(event) => onRestoreUsernameChange(event.target.value)} maxLength={32} autoComplete="off" /></label></>}
              {dialog.kind === 'student-transfer' && <><h3>Giữ nguyên toàn bộ lịch sử học tập</h3><p>Giáo viên cũ mất quyền xem sau khi chuyển. Học sinh sẽ được gỡ khỏi những lớp không thuộc giáo viên mới.</p><label><span>Giáo viên hiện tại</span><input value={dialog.student.teacherName ?? 'Chưa gán giáo viên'} disabled /></label><label><span>Giáo viên tiếp nhận</span><select value={replacementTeacherId} onChange={(event) => onReplacementChange(event.target.value)}><option value="">Chọn giáo viên</option>{replacementTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name} · mã {teacher.teacherCode ?? '—'}</option>)}</select></label>{replacementTeachers.length === 0 && <p className="learning-admin-lifecycle-warning">Chưa có giáo viên đang hoạt động khác để tiếp nhận học sinh.</p>}</>}
              {dialog.kind === 'teacher-archive' && <><h3>Khóa đăng nhập và bàn giao phạm vi phụ trách</h3><p>Học sinh, lớp và bài giao được chuyển cho giáo viên tiếp nhận; lịch sử vận hành vẫn được giữ nguyên.</p><div className="learning-admin-impact-row"><span>Học sinh cần chuyển</span><strong>{linkedStudentCount}</strong></div><div className="learning-admin-impact-row"><span>Lớp cần bàn giao</span><strong>{ownedClassroomCount}</strong></div><label><span>Giáo viên tiếp nhận</span><select value={replacementTeacherId} onChange={(event) => onReplacementChange(event.target.value)}><option value="">Chọn giáo viên</option>{replacementTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name} · mã {teacher.teacherCode ?? '—'}</option>)}</select></label>{replacementTeachers.length === 0 && (linkedStudentCount > 0 || ownedClassroomCount > 0) && <p className="learning-admin-lifecycle-warning">Cần tạo hoặc khôi phục một giáo viên khác để tiếp nhận học sinh và lớp trước khi lưu trữ.</p>}</>}
              {dialog.kind === 'teacher-restore' && <><h3>Mở lại tài khoản và mã giáo viên</h3><p>Giáo viên có thể đăng nhập và nhận học sinh mới. Lớp cũ vẫn ở trạng thái lưu trữ và học sinh đã chuyển không tự động quay lại.</p></>}
              {dialog.kind === 'student-purge' && <><h3>Thao tác này không thể hoàn tác</h3><p>Toàn bộ tiến trình, điểm, đáp án và lịch sử luyện tập của học sinh sẽ bị xóa khỏi hệ thống.</p><div className="learning-admin-impact-row"><span>Được phép xóa từ</span><strong>{formatDate(deletionAvailableAt)}</strong></div>{!deletionReady && <p className="learning-admin-lifecycle-warning">Tài khoản vẫn đang trong 30 ngày có thể khôi phục.</p>}<label><span>Nhập <b>{dialog.student.username}</b> để xác nhận</span><input value={purgeConfirmation} onChange={(event) => onPurgeConfirmationChange(event.target.value)} autoComplete="off" /></label></>}
              {isDiscard && <><h3>Chỉ xóa ngay khi tài khoản chưa có dữ liệu cần giữ</h3><p>Thao tác này xóa vĩnh viễn tài khoản tạo nhầm và không thể hoàn tác. Hệ thống sẽ kiểm tra lại điều kiện khi xác nhận.</p>{deletionReviewLoading && <p>Đang kiểm tra dữ liệu liên quan...</p>}{deletionReview && !deletionReview.canDelete && <div className="learning-admin-lifecycle-warning"><p>Chưa thể xóa ngay vì tài khoản có:</p><ul>{deletionReview.blockers.map((blocker) => <li key={blocker}>{blocker}</li>)}</ul><button type="button" className="is-secondary" onClick={onArchiveSuggested}>Chuyển sang lưu trữ</button></div>}{deletionReview?.canDelete && <><p>Tài khoản đủ điều kiện xóa ngay.</p><label><span>Nhập <b>{account.username}</b> để xác nhận</span><input value={purgeConfirmation} onChange={(event) => onPurgeConfirmationChange(event.target.value)} autoComplete="off" /></label></>}</>}

              {(isArchive || isTransfer) && <label><span>Lý do thao tác</span><select value={reason} onChange={(event) => onReasonChange(event.target.value)}>{isTransfer ? <><option>Điều chỉnh giáo viên phụ trách</option><option>Thay đổi lớp học</option><option>Theo yêu cầu của giáo viên</option></> : <><option>Không còn thuộc phạm vi quản lý</option><option>Tài khoản tạo trùng</option><option>Theo yêu cầu của người dùng</option><option>Ngừng tham gia hệ thống</option></>}</select></label>}
            </div>
            {error && <p className="learning-admin-modal-error" role="alert">{error}</p>}
            <footer><button type="button" className="is-secondary" disabled={busy} onClick={onClose}>Hủy</button><button type="submit" className={isArchive || isPurge || isDiscard ? 'is-danger' : ''} disabled={!canSubmit}>{submitLabel}</button></footer>
          </form>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
