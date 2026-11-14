'use client'

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { ClassroomExamManagement } from './ClassroomExamManagement'
import { ClassroomLearningProgress } from './ClassroomLearningProgress'
import { ClassroomLessonAssignments } from './ClassroomLessonAssignments'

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

type ClassroomStudent = {
  id: string
  name: string
  username: string
  status: string
  joinedAt: number
  submissionCount: number
  averageScore10: number | null
}

type ClassroomSnapshot = {
  activeMemberCount: number
  learnerWithDataCount: number
  submissionCount: number
  studentAverageSum: number
  studentAverageCount: number
}

function classroomStatusLabel(status: ClassroomRow['status']) {
  if (status === 'planning') return 'Chưa mở'
  if (status === 'active') return 'Đang hoạt động'
  return 'Đã kết thúc'
}

function OpenClassroomIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v16H5V4Zm4 4h6M9 12h6M9 16h4" /></svg> }
function CloseClassroomIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" /><path d="m9 9 6 6M15 9l-6 6" /></svg> }
function DeleteClassroomIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5" /></svg> }

type DeletionReview = { mode: 'delete' | 'hide'; studentCount: number; studentNames: string[] }

function ClassroomActionButton({ label, tone = 'default', onClick, children }: {
  label: string
  tone?: 'default' | 'primary' | 'muted'
  onClick: () => void
  children: ReactNode
}) {
  return <button type="button" className={`management-classroom-icon-action is-${tone}`} aria-label={label} data-tooltip={label} onClick={onClick}>{children}</button>
}

export function ClassroomManagementView({ role, teachers, onViewStudent, onDataChanged }: { role: 'admin' | 'teacher'; teachers: TeacherOption[]; onViewStudent?: (studentId: string) => void; onDataChanged?: () => Promise<void> }) {
  const activeTeachers = teachers.filter((teacher) => teacher.status === 'active' && teacher.codeStatus === 'active')
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([])
  const [classrooms, setClassrooms] = useState<ClassroomRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [listLoadFailed, setListLoadFailed] = useState(false)
  const [detailLoadFailed, setDetailLoadFailed] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<ClassroomRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ClassroomRow | null>(null)
  const [deleteReview, setDeleteReview] = useState<DeletionReview | null>(null)
  const [deleteConfirmation, setDeleteConfirmation] = useState('')
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const deleteRequiresNameConfirmation = deleteTarget?.status === 'planning' || deleteTarget?.status === 'active'
  const [query, setQuery] = useState('')
  const [yearFilter, setYearFilter] = useState('all')
  const [gradeFilter, setGradeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'active' | 'closed'>('active')
  const [selectedClassroomId, setSelectedClassroomId] = useState<string | null>(null)
  const [classroomStudents, setClassroomStudents] = useState<ClassroomStudent[]>([])
  const [classroomSnapshot, setClassroomSnapshot] = useState<ClassroomSnapshot | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailTab, setDetailTab] = useState<'overview' | 'students' | 'learning' | 'assignments' | 'exams' | 'settings'>('overview')
  const [form, setForm] = useState({ name: '', academicYearId: '', gradeLevel: '7', teacherId: activeTeachers[0]?.id ?? '', enrollmentOpen: true })
  const availableYears = academicYears.filter((year) => ['planning', 'active'].includes(year.status))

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
      setListLoadFailed(false)
      setForm((current) => ({
        ...current,
        academicYearId: current.academicYearId || nextYears.find((year) => year.status === 'active' && year.registrationOpen)?.id || nextYears.find((year) => year.status === 'active')?.id || nextYears.find((year) => year.status === 'planning')?.id || '',
        teacherId: current.teacherId || activeTeachers[0]?.id || '',
      }))
    } catch (reason) {
      setListLoadFailed(true)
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
      if (statusFilter === 'active' && !['planning', 'active'].includes(classroom.status)) return false
      if (statusFilter === 'closed' && !['closed', 'archived'].includes(classroom.status)) return false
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
      await onDataChanged?.()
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
      await onDataChanged?.()
      if (selectedClassroomId === classroom.id) await loadClassroomDetail(classroom.id)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa cập nhật được lớp.')
    } finally {
      setBusy(false)
    }
  }

  async function openDelete(classroom: ClassroomRow) {
    setDeleteTarget(classroom)
    setDeleteReview(null)
    setDeleteConfirmation('')
    setDeleteError(null)
    setDeleteLoading(true)
    try {
      const response = await fetch(`/api/management/classrooms/${classroom.id}/discard`, { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa kiểm tra được lớp.')
      setDeleteReview(data.review)
    } catch (reason) {
      setDeleteError(reason instanceof Error ? reason.message : 'Chưa kiểm tra được lớp.')
    } finally {
      setDeleteLoading(false)
    }
  }

  async function deleteClassroom() {
    if (!deleteTarget || !deleteReview || (deleteRequiresNameConfirmation && deleteConfirmation !== deleteTarget.name)) return
    setDeleteLoading(true)
    setDeleteError(null)
    try {
      const response = await fetch(`/api/management/classrooms/${deleteTarget.id}/discard`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: deleteRequiresNameConfirmation ? deleteConfirmation : undefined, expectedMode: deleteReview.mode }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        if (response.status === 409) setDeleteReview(null)
        throw new Error(data.error ?? 'Chưa xóa được lớp.')
      }
      setNotice(`Đã xóa lớp ${deleteTarget.name} khỏi danh sách.`)
      setSelectedClassroomId(null)
      setDeleteTarget(null)
      await loadData()
      await onDataChanged?.()
    } catch (reason) {
      setDeleteError(reason instanceof Error ? reason.message : 'Chưa xóa được lớp.')
    } finally {
      setDeleteLoading(false)
    }
  }

  const deleteDialog = deleteTarget && <div className="management-practical-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !deleteLoading) setDeleteTarget(null) }}>
    <section role="dialog" aria-modal="true" aria-label="Xóa lớp tạo nhầm" className="management-practical-detail management-classroom-delete-dialog">
      <header><div><span>Kiểm tra trước khi xóa</span><h2>{deleteTarget.name}</h2><p>{deleteTarget.academicYearLabel} · Khối {deleteTarget.gradeLevel} · {deleteTarget.teacherName ?? 'Chưa gán giáo viên'}</p></div><button type="button" onClick={() => setDeleteTarget(null)} disabled={deleteLoading} aria-label="Đóng">×</button></header>
      <div className="management-practical-detail-body">
        {deleteLoading && !deleteReview && <p>Đang kiểm tra dữ liệu lớp...</p>}
        {deleteError && <p className="management-inline-error" role="alert">{deleteError}{!deleteReview && <button type="button" onClick={() => void openDelete(deleteTarget)}>Kiểm tra lại</button>}</p>}
        {deleteReview && <>
          <p><strong>{deleteReview.studentCount} học sinh đang trong lớp.</strong> {deleteReview.studentNames.join(', ')}{deleteReview.studentCount > deleteReview.studentNames.length ? '…' : ''}</p>
          <p>Học sinh sẽ chuyển sang “Chưa xếp lớp”; tài khoản và hồ sơ học tập của các em vẫn được giữ.</p>
          <p>{deleteReview.mode === 'delete' ? 'Lớp chưa có dữ liệu học tập: lớp sẽ được xóa hẳn.' : 'Lớp đã có dữ liệu học tập: lớp sẽ ẩn khỏi danh sách, còn bài làm và lịch sử vẫn được giữ để tra cứu.'}</p>
          {deleteRequiresNameConfirmation && <label><span>Nhập đúng tên lớp để xác nhận</span><input value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} autoComplete="off" /></label>}
          <footer><button type="button" onClick={() => setDeleteTarget(null)} disabled={deleteLoading}>Hủy</button><button type="button" className="is-danger" disabled={deleteLoading || (deleteRequiresNameConfirmation && deleteConfirmation !== deleteTarget.name)} onClick={() => void deleteClassroom()}>{deleteLoading ? 'Đang xóa...' : 'Xóa lớp'}</button></footer>
        </>}
      </div>
    </section>
  </div>

  async function openClassroom(classroom: ClassroomRow) {
    setSelectedClassroomId(classroom.id)
    setDetailTab('overview')
    await loadClassroomDetail(classroom.id)
  }

  async function loadClassroomDetail(classroomId: string) {
    setDetailLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/management/classrooms/${classroomId}`, { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tải được chi tiết lớp.')
      setClassroomStudents(data.students ?? [])
      setClassroomSnapshot(data.snapshot ?? null)
      setDetailLoadFailed(false)
    } catch (reason) {
      setDetailLoadFailed(true)
      setError(reason instanceof Error ? reason.message : 'Chưa tải được chi tiết lớp.')
      setClassroomStudents([])
      setClassroomSnapshot(null)
    } finally {
      setDetailLoading(false)
    }
  }

  const selectedClassroom = classrooms.find((classroom) => classroom.id === selectedClassroomId) ?? null
  const studentsWithResults = classroomStudents.filter((student) => student.averageScore10 !== null)
  const classroomAverageScore = studentsWithResults.length > 0
    ? Math.round(studentsWithResults.reduce((sum, student) => sum + (student.averageScore10 ?? 0), 0) / studentsWithResults.length * 10) / 10
    : null
  const isHistorical = selectedClassroom !== null && ['closed', 'archived'].includes(selectedClassroom.status)
  const reportMemberCount = isHistorical ? (classroomSnapshot?.activeMemberCount ?? classroomStudents.length) : classroomStudents.length
  const reportSubmissionCount = isHistorical ? (classroomSnapshot?.submissionCount ?? classroomStudents.reduce((sum, student) => sum + student.submissionCount, 0)) : classroomStudents.reduce((sum, student) => sum + student.submissionCount, 0)
  const reportAverageScore = isHistorical && classroomSnapshot
    ? (classroomSnapshot.studentAverageCount > 0
      ? Math.round(classroomSnapshot.studentAverageSum / classroomSnapshot.studentAverageCount * 10) / 10 : null)
    : classroomAverageScore

  if (selectedClassroom) {
    return (
      <section className="management-classroom-detail-view">
        <header className="management-classroom-detail-heading">
          <button type="button" onClick={() => { setSelectedClassroomId(null); setClassroomStudents([]); setConfirmAction(null) }}>← Danh sách lớp</button>
          <div><span>Khối {selectedClassroom.gradeLevel} · {selectedClassroom.academicYearLabel ?? 'Năm học hiện tại'}</span><h1>{selectedClassroom.name}</h1><p>{selectedClassroom.teacherName ?? 'Chưa gán giáo viên'} · {classroomStatusLabel(selectedClassroom.status)}</p></div>
          <div><strong>{isHistorical ? reportMemberCount : selectedClassroom.activeStudentCount}</strong><span>{isHistorical ? 'học sinh lúc kết thúc' : 'học sinh đang trong lớp'}</span></div>
        </header>
        <nav className="management-classroom-tabs" aria-label="Khu vực quản lý lớp">
          <button type="button" className={detailTab === 'overview' ? 'is-active' : ''} onClick={() => setDetailTab('overview')}>Tổng quan</button>
          <button type="button" className={detailTab === 'students' ? 'is-active' : ''} onClick={() => setDetailTab('students')}>{isHistorical ? 'Đã tham gia' : 'Học sinh'} <span>{isHistorical ? classroomStudents.length : selectedClassroom.activeStudentCount}</span></button>
          <button type="button" className={detailTab === 'learning' ? 'is-active' : ''} onClick={() => setDetailTab('learning')}>Tiến độ học tập</button>
          {role === 'teacher' && <button type="button" className={detailTab === 'assignments' ? 'is-active' : ''} onClick={() => setDetailTab('assignments')}>Bài học giao</button>}
          <button type="button" className={detailTab === 'exams' ? 'is-active' : ''} onClick={() => setDetailTab('exams')}>Bài kiểm tra</button>
          <button type="button" className={detailTab === 'settings' ? 'is-active' : ''} onClick={() => setDetailTab('settings')}>Thiết lập</button>
        </nav>
        {notice && <p className="management-inline-notice" role="status">{notice}</p>}
        {error && <p className="management-inline-error" role="alert">{error}{detailLoadFailed && <button type="button" onClick={() => void openClassroom(selectedClassroom)}>Thử lại</button>}</p>}
        {detailLoading ? <div className="management-list-skeleton is-page" aria-label="Đang tải chi tiết lớp"><i /><i /><i /></div> : !detailLoadFailed && <>
          {detailTab === 'overview' && <div className="management-classroom-overview">
            <section className="management-classroom-kpis"><div><span>{isHistorical ? 'Học sinh lúc kết thúc' : 'Học sinh đang học'}</span><strong>{reportMemberCount}</strong><small>{isHistorical ? (classroomSnapshot ? 'theo báo cáo đã chốt' : 'theo hồ sơ còn lưu') : 'theo danh sách phân lớp hiện tại'}</small></div><div><span>Lượt làm bài</span><strong>{reportSubmissionCount}</strong><small>phát sinh trong lớp này</small></div><div><span>Điểm trung bình</span><strong>{reportAverageScore === null ? '—' : `${reportAverageScore}/10`}</strong><small>{isHistorical ? (classroomSnapshot ? 'theo báo cáo đã chốt' : 'theo hồ sơ còn lưu') : `${studentsWithResults.length} học sinh đã có kết quả`}</small></div></section>
            <section className="management-classroom-focus"><header><span>Nhịp học của lớp</span><h2>{isHistorical ? 'Kết quả khi kết thúc lớp' : 'Nhìn nhanh trước khi giao bài'}</h2></header>{isHistorical ? <><div><span>Có dữ liệu học tập</span><b>{classroomSnapshot?.learnerWithDataCount ?? classroomStudents.filter((student) => student.submissionCount > 0).length}</b></div><p>{classroomSnapshot ? 'Số liệu tổng quan được chốt khi kết thúc lớp. Danh sách cá nhân có thể thay đổi nếu tài khoản được xóa vĩnh viễn.' : 'Lớp này chưa có báo cáo đã chốt; số liệu được tính từ hồ sơ còn lưu.'}</p></> : classroomStudents.length === 0 ? <p>Chưa có học sinh trong lớp. Học sinh có thể chọn lớp khi đăng ký hoặc được phân lớp từ trang Học sinh.</p> : <><div><span>Đã có hoạt động</span><b>{classroomStudents.filter((student) => student.submissionCount > 0).length}/{classroomStudents.length}</b></div><div><span>Chưa có bài làm</span><b>{classroomStudents.filter((student) => student.submissionCount === 0).length}</b></div><p>Dùng tab Bài kiểm tra để tạo đề theo số câu, thời lượng, độ khó và nội dung phù hợp riêng cho lớp {selectedClassroom.name}.</p></>}</section>
          </div>}
          {detailTab === 'students' && <section className="management-classroom-students"><header><div><span>Thành viên lớp</span><h2>Học sinh</h2></div><a href="/management?section=students">Quản lý tài khoản học sinh →</a></header><div><header><span>Học sinh</span><span>Hoạt động</span><span>Điểm trung bình</span></header>{classroomStudents.map((student) => <article key={student.id}><div data-label="Học sinh"><strong>{student.name}</strong><small>@{student.username}</small></div><div data-label="Hoạt động"><strong>{student.submissionCount}</strong><small>lượt làm bài</small></div><div data-label="Điểm trung bình"><strong>{student.averageScore10 === null ? '—' : `${student.averageScore10}/10`}</strong></div></article>)}{classroomStudents.length === 0 && <p>Chưa có học sinh trong lớp.</p>}</div></section>}
          {detailTab === 'learning' && <ClassroomLearningProgress key={`${selectedClassroom.id}:${selectedClassroom.status}`} classroomId={selectedClassroom.id} gradeLevel={selectedClassroom.gradeLevel} historical={isHistorical} onViewStudent={onViewStudent} />}
          {detailTab === 'assignments' && role === 'teacher' && <ClassroomLessonAssignments key={`${selectedClassroom.id}:${selectedClassroom.status}`} classroom={selectedClassroom} />}
          {detailTab === 'exams' && <ClassroomExamManagement classroom={selectedClassroom} />}
          {detailTab === 'settings' && <section className="management-classroom-settings"><header><div><span>Thiết lập lớp</span><h2>Vận hành {selectedClassroom.name}</h2><p>Điều chỉnh đăng ký và kết thúc lớp. Kết quả học tập hiện có luôn được giữ lại.</p></div></header><dl><div><dt>Năm học</dt><dd>{selectedClassroom.academicYearLabel ?? 'Chưa xác định'}</dd></div><div><dt>Khối</dt><dd>Khối {selectedClassroom.gradeLevel}</dd></div><div><dt>Giáo viên phụ trách</dt><dd>{selectedClassroom.teacherName ?? 'Chưa gán giáo viên'}</dd></div><div><dt>Trạng thái</dt><dd>{classroomStatusLabel(selectedClassroom.status)}</dd></div></dl><section><div><strong>Cho học sinh chọn lớp khi đăng ký</strong><p>Chỉ áp dụng khi lớp đang hoạt động.</p></div><button type="button" className={`management-enrollment-toggle ${selectedClassroom.enrollmentOpen ? 'is-open' : ''}`} disabled={busy || selectedClassroom.status !== 'active'} onClick={() => void updateClassroom(selectedClassroom, { enrollmentOpen: !selectedClassroom.enrollmentOpen })}><i />{selectedClassroom.enrollmentOpen ? 'Đang mở' : 'Đang đóng'}</button></section><footer>{selectedClassroom.status === 'planning' && <button type="button" disabled={busy} onClick={() => void updateClassroom(selectedClassroom, { status: 'active' })}>Kích hoạt lớp</button>}{selectedClassroom.status === 'active' && <button type="button" disabled={busy} onClick={() => setConfirmAction(selectedClassroom)}>Kết thúc lớp</button>}<button type="button" disabled={busy} onClick={() => void openDelete(selectedClassroom)}>Xóa lớp tạo nhầm</button></footer>{confirmAction?.id === selectedClassroom.id && <div className="management-inline-confirm is-detail"><p><strong>Kết thúc lớp?</strong><span>Học sinh được gỡ khỏi lớp nhưng lịch sử học tập vẫn được giữ.</span></p><button type="button" onClick={() => setConfirmAction(null)}>Hủy</button><button type="button" className="is-confirm" disabled={busy} onClick={() => void updateClassroom(selectedClassroom, { status: 'closed' })}>Xác nhận</button></div>}</section>}
        </>}
        {deleteDialog}
      </section>
    )
  }

  return (
    <section className="management-classrooms-view">
      <div className="management-section-heading">
        <div><h1>Lớp học</h1></div>
        <button type="button" onClick={() => setCreateOpen((open) => !open)} disabled={loading || availableYears.length === 0 || (role === 'admin' && activeTeachers.length === 0)}>
          {createOpen ? 'Đóng biểu mẫu' : 'Tạo lớp mới'}
        </button>
      </div>

      {!loading && !error && availableYears.length === 0 && <p className="management-inline-notice" role="status">{role === 'admin' ? <>Cần tạo năm học đang hoạt động trước khi tạo lớp. <a href="/management?section=settings">Mở thiết lập năm học</a>.</> : 'Chưa có năm học đang hoạt động. Vui lòng liên hệ quản trị viên để tạo lớp.'}</p>}
      {!loading && !error && availableYears.length > 0 && role === 'admin' && activeTeachers.length === 0 && <p className="management-inline-notice" role="status">Cần có giáo viên đang hoạt động trước khi tạo lớp.</p>}

      {createOpen && <form className="management-create-strip" onSubmit={(event) => void createClassroom(event)}>
        <header><strong>Tạo lớp mới</strong></header>
        <label><span>Tên lớp</span><input value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} placeholder="Ví dụ: 8A" required minLength={2} maxLength={80} /><small>Tên lớp cần khác các lớp đã có trong cùng năm học, kể cả lớp đã kết thúc.</small></label>
        <label><span>Năm học</span><select value={form.academicYearId} onChange={(event) => setForm((current) => ({ ...current, academicYearId: event.target.value }))} required>{availableYears.map((year) => <option key={year.id} value={year.id}>{year.label}</option>)}</select></label>
        <label><span>Khối</span><select value={form.gradeLevel} onChange={(event) => setForm((current) => ({ ...current, gradeLevel: event.target.value }))}><option value="7">Khối 7</option><option value="8">Khối 8</option><option value="9">Khối 9</option></select></label>
        {role === 'admin' && <label><span>Giáo viên phụ trách</span><select value={form.teacherId} onChange={(event) => setForm((current) => ({ ...current, teacherId: event.target.value }))} required>{activeTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select></label>}
        <label className="management-switch-field"><input type="checkbox" checked={form.enrollmentOpen} onChange={(event) => setForm((current) => ({ ...current, enrollmentOpen: event.target.checked }))} /><span>Cho phép học sinh chọn lớp khi đăng ký</span></label>
        <button type="submit" disabled={busy || form.name.trim().length < 2 || !form.academicYearId || (role === 'admin' && !form.teacherId)}>{busy ? 'Đang tạo...' : 'Tạo lớp'}</button>
      </form>}

      {notice && <p className="management-inline-notice" role="status">{notice}</p>}
      {error && <p className="management-inline-error" role="alert">{error}<button type="button" onClick={() => void loadData()}>Thử lại</button></p>}

      <div className="management-filter-line">
        <label className="is-search"><span>Tìm lớp</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={role === 'admin' ? 'Tên lớp hoặc giáo viên' : 'Nhập tên lớp'} /></label>
        <label><span>Năm học</span><select value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}><option value="all">Tất cả</option>{academicYears.map((year) => <option key={year.id} value={year.id}>{year.label}</option>)}</select></label>
        <label><span>Khối</span><select value={gradeFilter} onChange={(event) => setGradeFilter(event.target.value)}><option value="all">Tất cả</option><option value="7">Khối 7</option><option value="8">Khối 8</option><option value="9">Khối 9</option></select></label>
        <label><span>Trạng thái</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}><option value="active">Đang hoạt động</option><option value="closed">Đã kết thúc</option></select></label>
      </div>

      {loading ? <div className="management-list-skeleton" aria-label="Đang tải lớp học"><i /><i /><i /></div> : !listLoadFailed && <div className={`management-classroom-table ${role === 'teacher' ? 'is-teacher-scope' : ''}`}>
        <header><span>Lớp</span>{role === 'admin' && <span>Phụ trách</span>}<span>Học sinh</span><span>Đăng ký</span><span>Thao tác</span></header>
        {filteredClassrooms.map((classroom) => <article key={classroom.id}>
          <div data-label="Lớp"><strong>{classroom.name}</strong><small>Khối {classroom.gradeLevel} · {classroom.academicYearLabel ?? 'Chưa rõ năm học'}</small><em data-status={classroom.status}>{classroomStatusLabel(classroom.status)}</em></div>
          {role === 'admin' && <div data-label="Phụ trách"><strong>{classroom.teacherName ?? 'Chưa gán giáo viên'}</strong><small>Mã nội bộ: {classroom.id.slice(0, 8)}</small></div>}
          <div data-label="Học sinh"><strong className="is-number">{classroom.activeStudentCount}</strong><small>đang trong lớp</small></div>
          <div data-label="Đăng ký"><button type="button" className={`management-enrollment-toggle ${classroom.enrollmentOpen ? 'is-open' : ''}`} disabled={busy || classroom.status !== 'active'} onClick={() => void updateClassroom(classroom, { enrollmentOpen: !classroom.enrollmentOpen })}><i />{classroom.enrollmentOpen ? 'Đang mở' : 'Đang đóng'}</button></div>
          <div className="management-row-actions" data-label="Thao tác">
            <ClassroomActionButton label="Mở không gian lớp" tone="primary" onClick={() => void openClassroom(classroom)}><OpenClassroomIcon /></ClassroomActionButton>
            {classroom.status === 'active' && <ClassroomActionButton label="Kết thúc lớp" onClick={() => setConfirmAction(classroom)}><CloseClassroomIcon /></ClassroomActionButton>}
            <ClassroomActionButton label="Xóa lớp tạo nhầm" tone="muted" onClick={() => void openDelete(classroom)}><DeleteClassroomIcon /></ClassroomActionButton>
          </div>
          {confirmAction?.id === classroom.id && <div className="management-inline-confirm"><p><strong>Kết thúc lớp?</strong><span>Học sinh được gỡ khỏi lớp nhưng lịch sử học tập vẫn được giữ.</span></p><button type="button" onClick={() => setConfirmAction(null)}>Hủy</button><button type="button" className="is-confirm" disabled={busy} onClick={() => void updateClassroom(classroom, { status: 'closed' })}>Xác nhận</button></div>}
        </article>)}
        {filteredClassrooms.length === 0 && <div className="management-empty-state"><strong>{classrooms.length === 0 ? 'Chưa có lớp học nào' : 'Không có lớp phù hợp'}</strong><p>{classrooms.length === 0 ? 'Chọn Tạo lớp mới để bắt đầu.' : 'Thử thay đổi từ khóa hoặc bộ lọc.'}</p></div>}
      </div>}
      {deleteDialog}
    </section>
  )
}
