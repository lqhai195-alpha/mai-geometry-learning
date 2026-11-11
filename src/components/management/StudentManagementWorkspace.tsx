'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Button, Dialog, Menu, MenuItem, MenuTrigger, Modal, ModalOverlay, Popover } from 'react-aria-components'
import {
  compareVietnamese,
  formatManagementScore,
  type ManagedClassroomOption,
  type ManagedStudentRow,
} from './managementWorkspaceModels'
import { PracticalSubmissionManagement } from './PracticalSubmissionManagement'

type StudentSort = 'practice' | 'name'

function SearchIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg> }
function DetailsIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V9M12 19V5M19 19v-7M3 19h18" /></svg> }
function RestoreIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8V4M5 4h4M5.5 4.5A8 8 0 1 1 4 14M9 12h6" /></svg> }
function MoveClassIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h11M12 4l3 3-3 3M20 17H9M12 14l-3 3 3 3" /></svg> }
function CloseIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg> }
function MoreIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg> }

function IconAction({ label, tone = 'default', onClick, children }: {
  label: string
  tone?: 'default' | 'danger'
  onClick: () => void
  children: ReactNode
}) {
  return <button type="button" className={`management-student-icon-action ${tone === 'danger' ? 'is-danger' : ''}`} aria-label={label} data-tooltip={label} onClick={onClick}>{children}</button>
}

type StudentActionProps = {
  onViewResults: (studentId: string) => void
  onMoveClass: (student: ManagedStudentRow) => void
  onEdit?: (studentId: string) => void
  onTransferTeacher?: (studentId: string) => void
  onResetPassword: (studentId: string) => void
  onArchive: (studentId: string) => void
  onDiscard: (studentId: string) => void
  onRestore: (studentId: string) => void
  onPurge?: (studentId: string) => void
}

function StudentActions({ student, ...actions }: StudentActionProps & { student: ManagedStudentRow }) {
  const secondaryActions = student.status === 'active'
    ? [
        ...(actions.onEdit ? [{ id: 'edit', label: 'Chỉnh sửa thông tin', onAction: () => actions.onEdit?.(student.id) }] : []),
        ...(actions.onTransferTeacher ? [{ id: 'transfer', label: 'Chuyển giáo viên phụ trách', onAction: () => actions.onTransferTeacher?.(student.id) }] : []),
        { id: 'reset', label: 'Reset mật khẩu', onAction: () => actions.onResetPassword(student.id) },
        { id: 'archive', label: 'Ngừng sử dụng tài khoản', tone: 'danger', onAction: () => actions.onArchive(student.id) },
        { id: 'discard', label: 'Xóa tài khoản tạo nhầm', tone: 'danger', onAction: () => actions.onDiscard(student.id) },
      ]
    : actions.onPurge
      ? [{ id: 'purge', label: 'Xóa dữ liệu vĩnh viễn', tone: 'danger', onAction: () => actions.onPurge?.(student.id) }]
      : []

  return <div className="management-student-actions" data-label="Thao tác">
    <IconAction label="Mở hồ sơ học tập" onClick={() => actions.onViewResults(student.id)}><DetailsIcon /></IconAction>
    {student.status === 'active' ? <>
      <IconAction label="Chuyển lớp" onClick={() => actions.onMoveClass(student)}><MoveClassIcon /></IconAction>
    </> : <>
      <IconAction label="Khôi phục tài khoản" onClick={() => actions.onRestore(student.id)}><RestoreIcon /></IconAction>
    </>}
    {secondaryActions.length > 0 && <MenuTrigger>
      <Button className="management-student-icon-action" aria-label={`Thao tác khác với ${student.name}`} data-tooltip="Thao tác khác"><MoreIcon /></Button>
      <Popover className="learning-admin-action-popover" placement="bottom end">
        <Menu aria-label={`Thao tác khác với ${student.name}`} onAction={(key) => secondaryActions.find((action) => action.id === key)?.onAction()}>
          {secondaryActions.map((action) => <MenuItem key={action.id} id={action.id} className={action.tone === 'danger' ? 'is-danger' : ''}>{action.label}</MenuItem>)}
        </Menu>
      </Popover>
    </MenuTrigger>}
  </div>
}

function StudentDataTable({ students, showRank = false, actions }: {
  students: ManagedStudentRow[]
  showRank?: boolean
  actions: StudentActionProps
}) {
  return <div className="management-student-data-table">
    <header><span>Họ tên</span><span>Tên đăng nhập</span><span>Lớp</span><span>Luyện tập trung bình</span><span>Kết quả kiểm tra</span><span>Thao tác</span></header>
    {students.map((student, index) => <article key={student.id}>
      <div data-label="Họ tên">{showRank && <b className="management-student-rank">#{index + 1}</b>}<span><strong>{student.name}</strong><small>{student.status === 'archived' ? 'Ngừng sử dụng' : student.mustChangePassword ? 'Cần đổi mật khẩu' : 'Đang hoạt động'}<span className="management-student-username"> · @{student.username}</span></small></span></div>
      <div data-label="Tên đăng nhập"><strong>@{student.username}</strong></div>
      <div data-label="Lớp"><strong>{student.classroom?.name ?? 'Chưa xếp lớp'}</strong><small>{student.classroom ? `Khối ${student.classroom.gradeLevel ?? '—'} · ${student.classroom.academicYearLabel ?? 'Năm học hiện tại'}` : 'Cần phân lớp'}{student.teacherName ? ` · ${student.teacherName}` : ''}</small></div>
      <div data-label="Luyện tập trung bình"><strong className="is-score">{formatManagementScore(student.averageScore10)}</strong><small>{student.completedQuizCount} nội dung có kết quả</small></div>
      <div data-label="Kết quả kiểm tra"><strong className="is-score">{formatManagementScore(student.examAverageScore10)}</strong><small>{student.completedExamCount} bài đã nộp</small></div>
      <StudentActions student={student} {...actions} />
    </article>)}
  </div>
}

export function StudentManagementWorkspace({
  role,
  initialView = 'all',
  students,
  classrooms,
  onViewResults,
  onEdit,
  onTransferTeacher,
  onResetPassword,
  onArchive,
  onDiscard,
  onRestore,
  onPurge,
  onDataChanged,
}: {
  role: 'admin' | 'teacher'
  initialView?: 'all' | 'practical'
  students: ManagedStudentRow[]
  classrooms: ManagedClassroomOption[]
  onViewResults: (studentId: string) => void
  onEdit?: (studentId: string) => void
  onTransferTeacher?: (studentId: string) => void
  onResetPassword: (studentId: string) => void
  onArchive: (studentId: string) => void
  onDiscard: (studentId: string) => void
  onRestore: (studentId: string) => void
  onPurge?: (studentId: string) => void
  onDataChanged: () => Promise<void>
}) {
  const [view, setView] = useState<'all' | 'classroom' | 'practical'>(initialView)
  const [query, setQuery] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [accountStatus, setAccountStatus] = useState<'active' | 'archived' | 'all'>('active')
  const [selectedTeacherId, setSelectedTeacherId] = useState('all')
  const [resultLevel, setResultLevel] = useState<'all' | 'none' | 'support' | 'steady' | 'strong'>('all')
  const [sort, setSort] = useState<StudentSort>('practice')
  const [selectedClassroomId, setSelectedClassroomId] = useState('all')
  const [moveTarget, setMoveTarget] = useState<ManagedStudentRow | null>(null)
  const [moveClassroomId, setMoveClassroomId] = useState('')
  const [moveBusy, setMoveBusy] = useState(false)
  const [moveError, setMoveError] = useState<string | null>(null)

  const filteredStudents = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('vi-VN')
    return students.filter((student) => {
      if (accountStatus !== 'all' && student.status !== accountStatus) return false
      if (role === 'admin' && selectedTeacherId !== 'all' && student.teacherId !== selectedTeacherId) return false
      if (resultLevel !== 'all') {
        if (resultLevel === 'none' && student.averageScore10 !== null) return false
        if (resultLevel === 'support' && (student.averageScore10 === null || student.averageScore10 >= 5)) return false
        if (resultLevel === 'steady' && (student.averageScore10 === null || student.averageScore10 < 5 || student.averageScore10 >= 8)) return false
        if (resultLevel === 'strong' && (student.averageScore10 === null || student.averageScore10 < 8)) return false
      }
      if (!normalizedQuery) return true
      return `${student.name} ${student.username} ${student.classroom?.name ?? ''}`.toLocaleLowerCase('vi-VN').includes(normalizedQuery)
    })
  }, [accountStatus, query, resultLevel, role, selectedTeacherId, students])

  const allStudents = useMemo(() => [...filteredStudents].sort((left, right) => compareVietnamese(left.name, right.name)), [filteredStudents])
  const classroomOptions = useMemo(() => classrooms
    .filter((classroom) => classroom.status === 'active')
    .sort((left, right) => (left.gradeLevel ?? 99) - (right.gradeLevel ?? 99) || compareVietnamese(left.name, right.name)), [classrooms])
  const hasUnassignedStudents = students.some((student) => !student.classroom)
  const teacherOptions = useMemo(() => {
    const teachers = new Map<string, string>()
    for (const student of students) {
      if (student.teacherId && student.teacherName) teachers.set(student.teacherId, student.teacherName)
    }
    return [...teachers].sort((left, right) => compareVietnamese(left[1], right[1]))
  }, [students])
  const classroomStudents = useMemo(() => filteredStudents.filter((student) => {
    if (selectedClassroomId === 'all') return true
    if (selectedClassroomId === 'unassigned') return !student.classroom
    return student.classroom?.id === selectedClassroomId
  }), [filteredStudents, selectedClassroomId])
  const classGroups = useMemo(() => {
    const groups = new Map<string, { id: string; name: string; gradeLevel: number | null; students: ManagedStudentRow[] }>()
    for (const student of classroomStudents) {
      const key = student.classroom?.id ?? 'unassigned'
      const group = groups.get(key) ?? { id: key, name: student.classroom?.name ?? 'Chưa xếp lớp', gradeLevel: student.classroom?.gradeLevel ?? null, students: [] }
      group.students.push(student)
      groups.set(key, group)
    }
    const result = [...groups.values()].sort((left, right) => {
      if (left.id === 'unassigned') return 1
      if (right.id === 'unassigned') return -1
      return (left.gradeLevel ?? 99) - (right.gradeLevel ?? 99) || compareVietnamese(left.name, right.name)
    })
    for (const group of result) group.students.sort((left, right) => sort === 'practice' ? (right.averageScore10 ?? -1) - (left.averageScore10 ?? -1) || compareVietnamese(left.name, right.name) : compareVietnamese(left.name, right.name))
    return result
  }, [classroomStudents, sort])

  useEffect(() => {
    if (selectedClassroomId === 'all' || (selectedClassroomId === 'unassigned' && hasUnassignedStudents)) return
    if (!classroomOptions.some((classroom) => classroom.id === selectedClassroomId)) setSelectedClassroomId('all')
  }, [classroomOptions, hasUnassignedStudents, selectedClassroomId])

  const studentActions: StudentActionProps = {
    onViewResults,
    onMoveClass: (student) => {
      const targets = classroomOptions.filter((classroom) => classroom.currentTeacherId === student.teacherId && classroom.id !== student.classroom?.id)
      setMoveTarget(student)
      setMoveClassroomId(targets[0]?.id ?? '')
      setMoveError(null)
    },
    onEdit,
    onTransferTeacher,
    onResetPassword,
    onArchive,
    onDiscard,
    onRestore,
    onPurge,
  }
  const moveClassOptions = moveTarget ? classroomOptions.filter((classroom) => classroom.currentTeacherId === moveTarget.teacherId && classroom.id !== moveTarget.classroom?.id) : []

  async function submitMoveClass() {
    if (!moveTarget || !moveClassroomId) return
    setMoveBusy(true)
    setMoveError(null)
    try {
      const response = await fetch(`/api/management/students/${moveTarget.id}/move-class`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ classroomId: moveClassroomId }) })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa chuyển được lớp cho học sinh.')
      setMoveTarget(null)
      await onDataChanged()
    } catch (reason) {
      setMoveError(reason instanceof Error ? reason.message : 'Chưa chuyển được lớp cho học sinh.')
    } finally { setMoveBusy(false) }
  }

  return <section className="management-student-workspace is-roster-workspace">
    <nav className="management-student-tabs" aria-label="Cách xem danh sách học sinh">
      <button type="button" role="tab" aria-selected={view === 'all'} className={view === 'all' ? 'is-active' : ''} onClick={() => { setView('all'); setQuery('') }}>Danh sách <span>{students.filter((student) => student.status === 'active').length}</span></button>
      <button type="button" role="tab" aria-selected={view === 'classroom'} className={view === 'classroom' ? 'is-active' : ''} onClick={() => { setView('classroom'); setQuery('') }}>Theo lớp</button>
      <button type="button" role="tab" aria-selected={view === 'practical'} className={view === 'practical' ? 'is-active' : ''} onClick={() => { setView('practical'); setQuery('') }}>Thực hành</button>
    </nav>

    {view !== 'practical' && <div className={`management-student-toolbar ${view === 'classroom' || role === 'admin' ? 'is-filtered' : ''}`} data-filters-open={filtersOpen}>
      <label className="management-student-search"><span>Tìm học sinh</span><div><SearchIcon /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tên hoặc tên đăng nhập" /></div></label>
      <button className="management-student-filter-toggle" type="button" aria-expanded={filtersOpen} aria-controls="management-student-filters" onClick={() => setFiltersOpen((open) => !open)}>Bộ lọc{[accountStatus !== 'active', selectedTeacherId !== 'all', resultLevel !== 'all', selectedClassroomId !== 'all'].filter(Boolean).length > 0 && <span aria-label="Đang áp dụng bộ lọc">{[accountStatus !== 'active', selectedTeacherId !== 'all', resultLevel !== 'all', selectedClassroomId !== 'all'].filter(Boolean).length}</span>}</button>
      <div id="management-student-filters" className="management-student-filter-fields">
        <label><span>Trạng thái</span><select value={accountStatus} onChange={(event) => setAccountStatus(event.target.value as typeof accountStatus)}><option value="active">Đang hoạt động</option><option value="all">Tất cả</option><option value="archived">Ngừng sử dụng</option></select></label>
        {role === 'admin' && <label><span>Giáo viên phụ trách</span><select value={selectedTeacherId} onChange={(event) => setSelectedTeacherId(event.target.value)}><option value="all">Tất cả giáo viên</option>{teacherOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>}
        <label><span>Mức kết quả</span><select value={resultLevel} onChange={(event) => setResultLevel(event.target.value as typeof resultLevel)}><option value="all">Tất cả kết quả</option><option value="none">Chưa có điểm</option><option value="support">Cần hỗ trợ · dưới 5</option><option value="steady">Đang tiến bộ · 5 đến dưới 8</option><option value="strong">Nắm chắc · từ 8</option></select></label>
        {view === 'classroom' && <label><span>Lớp</span><select value={selectedClassroomId} onChange={(event) => setSelectedClassroomId(event.target.value)}><option value="all">Tất cả lớp</option>{classroomOptions.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name}</option>)}{hasUnassignedStudents && <option value="unassigned">Chưa xếp lớp</option>}</select></label>}
        {view === 'classroom' && <label><span>Sắp xếp trong lớp</span><select value={sort} onChange={(event) => setSort(event.target.value as StudentSort)}><option value="practice">Theo điểm luyện tập</option><option value="name">Theo họ tên</option></select></label>}
      </div>
      <p>{view === 'classroom' ? classroomStudents.length : filteredStudents.length} học sinh phù hợp</p>
    </div>}

    {view === 'all' && (allStudents.length > 0 ? <StudentDataTable students={allStudents} actions={studentActions} /> : <div className="management-empty-state"><strong>Không có học sinh phù hợp</strong><p>Thử thay đổi từ khóa hoặc điều kiện lọc.</p></div>)}

    {view === 'classroom' && <div className="management-student-class-groups">{classGroups.map((group) => <section key={group.id}><header><div><span>{group.id === 'unassigned' ? 'Cần sắp xếp' : `Khối ${group.gradeLevel ?? '—'}`}</span><h2>{group.name}</h2></div><strong>{group.students.length} học sinh</strong></header><StudentDataTable students={group.students} showRank={sort === 'practice'} actions={studentActions} /></section>)}{classGroups.length === 0 && <div className="management-empty-state"><strong>Không có học sinh phù hợp</strong><p>Thử chọn lớp khác hoặc thay đổi điều kiện lọc.</p></div>}</div>}

    {view === 'practical' && <PracticalSubmissionManagement role={role} students={students} classrooms={classrooms} />}

    {moveTarget && <ModalOverlay isOpen isDismissable className="learning-admin-modal-overlay" onOpenChange={(open) => { if (!open && !moveBusy) setMoveTarget(null) }}><Modal className="learning-admin-modal is-confirm"><Dialog aria-label="Chuyển lớp cho học sinh"><section className="management-compact-dialog"><header><div><span>Sắp xếp lớp học</span><h2>Chuyển lớp cho {moveTarget.name}</h2><p>Lớp hiện tại: <b>{moveTarget.classroom?.name ?? 'Chưa xếp lớp'}</b>. Kết quả và lịch sử học tập được giữ nguyên.</p></div><Button className="learning-admin-modal-close" onPress={() => setMoveTarget(null)} aria-label="Đóng"><CloseIcon /></Button></header><label><span>Lớp mới</span><select value={moveClassroomId} onChange={(event) => setMoveClassroomId(event.target.value)} disabled={moveBusy || moveClassOptions.length === 0}><option value="">Chọn lớp đích</option>{moveClassOptions.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name} · Khối {classroom.gradeLevel ?? '—'}</option>)}</select></label>{moveClassOptions.length === 0 && <p className="management-dialog-note">Giáo viên phụ trách chưa có lớp đang hoạt động khác để chuyển.</p>}{moveError && <p className="learning-admin-modal-error" role="alert">{moveError}</p>}<footer><button type="button" className="is-secondary" disabled={moveBusy} onClick={() => setMoveTarget(null)}>Hủy</button><button type="button" disabled={moveBusy || !moveClassroomId} onClick={() => void submitMoveClass()}>{moveBusy ? 'Đang chuyển...' : 'Xác nhận chuyển lớp'}</button></footer></section></Dialog></Modal></ModalOverlay>}
  </section>
}
