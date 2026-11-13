'use client'

import { Button, Dialog, Modal, ModalOverlay } from 'react-aria-components'
import type { FormEvent } from 'react'
import type { ManagedClassroom, ManagedTeacher } from './managementModels'

export type AccountDialog =
  | { kind: 'teacher'; mode: 'create' | 'edit'; teacherId?: string }
  | { kind: 'student'; mode: 'create' | 'edit'; studentId?: string }

export type TeacherAccountForm = { teacherTitle: 'thay' | 'co'; name: string; username: string; phoneNumber: string }
export type StudentAccountForm = { name: string; username: string; teacherId: string; classroomId: string }

export function ManagementAccountDialog({
  dialog,
  teacherForm,
  studentForm,
  role,
  activeTeachers,
  classrooms,
  assignableAcademicYearId,
  teacherPhoneIsValid,
  formValid,
  busy,
  error,
  onTeacherFormChange,
  onStudentFormChange,
  onClose,
  onSubmit,
}: {
  dialog: AccountDialog
  teacherForm: TeacherAccountForm
  studentForm: StudentAccountForm
  role: 'admin' | 'teacher'
  activeTeachers: ManagedTeacher[]
  classrooms: ManagedClassroom[]
  assignableAcademicYearId: string | null
  teacherPhoneIsValid: boolean
  formValid: boolean
  busy: boolean
  error: string | null
  onTeacherFormChange: (form: TeacherAccountForm) => void
  onStudentFormChange: (form: StudentAccountForm) => void
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}) {
  const editingTeacher = dialog.kind === 'teacher' && dialog.mode === 'edit'
  const editingStudent = dialog.kind === 'student' && dialog.mode === 'edit'
  const availableClassrooms = classrooms.filter((classroom) => assignableAcademicYearId && classroom.status === 'active' && classroom.currentTeacherId === studentForm.teacherId && classroom.academicYearId === assignableAcademicYearId)
  const title = dialog.kind === 'teacher'
    ? editingTeacher ? 'Chỉnh sửa giáo viên' : 'Thêm giáo viên mới'
    : editingStudent ? 'Chỉnh sửa học sinh' : 'Thêm học sinh mới'
  const description = dialog.kind === 'teacher'
    ? dialog.mode === 'create'
      ? 'Hệ thống tạo mật khẩu tạm 6 số và mã giáo viên 4 số cố định.'
      : 'Tài khoản và mã giáo viên 4 số được giữ nguyên.'
    : dialog.mode === 'create'
      ? 'Mật khẩu tạm 6 số có hiệu lực 30 ngày; học sinh đổi mật khẩu khi đăng nhập. Có thể xếp lớp ngay hoặc để sau.'
      : 'Thay đổi họ tên hoặc tên đăng nhập. Chuyển giáo viên dùng thao tác riêng để bảo toàn phân quyền.'

  return <ModalOverlay isOpen isDismissable className="learning-admin-modal-overlay" onOpenChange={(open) => { if (!open && !busy) onClose() }}>
    <Modal className="learning-admin-modal">
      <Dialog aria-label={title}>
        <form onSubmit={onSubmit}>
          <header>
            <div><span>{dialog.mode === 'create' ? 'Tạo tài khoản' : 'Cập nhật tài khoản'}</span><h2>{title}</h2><p>{description}</p></div>
            <Button className="learning-admin-modal-close" onPress={onClose} aria-label="Đóng"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></Button>
          </header>
          <div className="learning-admin-modal-fields">
            {dialog.kind === 'teacher' ? <>
              <label className="is-compact"><span>Xưng hô</span><select value={teacherForm.teacherTitle} onChange={(event) => onTeacherFormChange({ ...teacherForm, teacherTitle: event.target.value as 'thay' | 'co' })}><option value="co">Cô</option><option value="thay">Thầy</option></select></label>
              <label><span>Họ và tên</span><input value={teacherForm.name} onChange={(event) => onTeacherFormChange({ ...teacherForm, name: event.target.value })} placeholder="Ví dụ: Phan Thị Mai" autoComplete="name" /></label>
              <label><span>Tên đăng nhập</span><input value={teacherForm.username} onChange={(event) => onTeacherFormChange({ ...teacherForm, username: event.target.value.toLowerCase() })} placeholder="Ví dụ: mai.hinhhoc" autoCapitalize="none" autoComplete="off" /></label>
              <label><span>Số điện thoại</span><input value={teacherForm.phoneNumber} onChange={(event) => onTeacherFormChange({ ...teacherForm, phoneNumber: event.target.value })} placeholder="Ví dụ: 0901 234 567" inputMode="tel" autoComplete="tel" aria-invalid={teacherForm.phoneNumber.length > 0 && !teacherPhoneIsValid} /><small>Học sinh sẽ dùng số này để gọi hoặc nhắn Zalo.</small></label>
            </> : <>
              <label><span>Họ và tên</span><input value={studentForm.name} onChange={(event) => onStudentFormChange({ ...studentForm, name: event.target.value })} placeholder="Ví dụ: Nguyễn Minh Anh" autoComplete="name" /></label>
              <label><span>Tên đăng nhập</span><input value={studentForm.username} onChange={(event) => onStudentFormChange({ ...studentForm, username: event.target.value.toLowerCase() })} placeholder="Ví dụ: minhanh.7a" autoCapitalize="none" autoComplete="off" /></label>
              {!editingStudent && <label><span>Giáo viên phụ trách</span>{role === 'teacher'
                ? <input value={activeTeachers[0]?.name ?? ''} readOnly />
                : <select value={studentForm.teacherId} onChange={(event) => onStudentFormChange({ ...studentForm, teacherId: event.target.value, classroomId: '' })}><option value="">Chọn giáo viên</option>{activeTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select>}<small>Học sinh sẽ xuất hiện trong danh sách quản lý của giáo viên này.</small></label>}
              {!editingStudent && <label><span>Lớp học</span><select value={studentForm.classroomId} onChange={(event) => onStudentFormChange({ ...studentForm, classroomId: event.target.value })}><option value="">Chưa xếp lớp</option>{availableClassrooms.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name} · Khối {classroom.gradeLevel ?? '—'}</option>)}</select><small>{availableClassrooms.length > 0 ? 'Có thể xếp lớp sau trong trang Học sinh.' : 'Chưa có lớp đang hoạt động của giáo viên này.'}</small></label>}
            </>}
          </div>
          {error && <p className="learning-admin-modal-error" role="alert">{error}</p>}
          <footer><button type="button" className="is-secondary" disabled={busy} onClick={onClose}>Hủy</button><button type="submit" disabled={busy || !formValid}>{busy ? 'Đang lưu...' : dialog.mode === 'create' ? 'Tạo tài khoản' : 'Lưu thay đổi'}</button></footer>
        </form>
      </Dialog>
    </Modal>
  </ModalOverlay>
}
