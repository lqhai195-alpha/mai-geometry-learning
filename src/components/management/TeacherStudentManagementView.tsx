'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'

type StudentRow = {
  id: string
  name: string
  username: string
  status: string
  mustChangePassword: boolean
  classroom: { id: string; name: string; gradeLevel: number | null; academicYearLabel: string | null } | null
  completedQuizCount: number
  averageScore10: number | null
  completedExamCount: number
  examAverageScore10: number | null
}

type ExamStatus = 'scheduled' | 'open' | 'closed' | 'results_published' | 'cancelled' | 'archived'
type ExamSummary = {
  id: string
  classroomId: string
  classroomName: string
  gradeLevel: number
  title: string
  questionCount: number
  openAt: number
  closeAt: number
  durationSeconds: number
  status: ExamStatus
  participantCount: number
  submissionCount: number
  averageScore10: number | null
}
type ExamRosterRow = {
  studentId: string
  name: string
  username: string
  participantStatus: string
  session: { status: string; startedAt: number | null; deadlineAt: number | null } | null
  submission: { id: string; score: number; total: number; submissionReason: string; createdAt: number } | null
}
type ExamDetail = { exam: ExamSummary; roster: ExamRosterRow[]; serverNow: number }
type StudentView = 'all' | 'classroom' | 'exam'
type StudentSort = 'practice' | 'name'

function SearchIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg> }
function DetailsIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V9M12 19V5M19 19v-7M3 19h18" /></svg> }
function KeyIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="12" r="4" /><path d="M12 12h8M17 12v3M20 12v2" /></svg> }
function ArchiveIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16v13H4V7ZM3 4h18v3H3V4Zm6 4h6" /></svg> }
function RestoreIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8V4M5 4h4M5.5 4.5A8 8 0 1 1 4 14M9 12h6" /></svg> }

function IconAction({ label, tone = 'default', onClick, children }: {
  label: string
  tone?: 'default' | 'danger'
  onClick: () => void
  children: ReactNode
}) {
  return <button type="button" className={`management-student-icon-action ${tone === 'danger' ? 'is-danger' : ''}`} aria-label={label} data-tooltip={label} onClick={onClick}>{children}</button>
}

function formatScore(value: number | null) {
  return value === null ? '—' : `${value.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/10`
}

function formatMoment(timestamp: number | null) {
  if (!timestamp) return '—'
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(timestamp * 1000))
}

function examStatusLabel(status: ExamStatus) {
  if (status === 'scheduled') return 'Sắp diễn ra'
  if (status === 'open') return 'Đang diễn ra'
  if (status === 'closed') return 'Chờ công bố'
  if (status === 'results_published') return 'Đã công bố'
  if (status === 'cancelled') return 'Đã hủy'
  return 'Đã lưu trữ'
}

function studentExamState(row: ExamRosterRow) {
  if (row.submission) return row.submission.submissionReason === 'timeout' ? 'Tự nộp khi hết giờ' : 'Đã nộp'
  if (row.session?.status === 'active') return 'Đang làm'
  if (row.session?.status === 'expired') return 'Hết giờ, chưa nộp'
  return 'Chưa bắt đầu'
}

function compareVietnamese(left: string, right: string) {
  return left.localeCompare(right, 'vi-VN', { sensitivity: 'base', numeric: true })
}

function StudentActions({ student, onViewResults, onResetPassword, onArchive, onRestore }: {
  student: StudentRow
  onViewResults: (studentId: string) => void
  onResetPassword: (studentId: string) => void
  onArchive: (studentId: string) => void
  onRestore: (studentId: string) => void
}) {
  return <div className="management-student-actions" data-label="Thao tác">
    <IconAction label="Xem kết quả học tập" onClick={() => onViewResults(student.id)}><DetailsIcon /></IconAction>
    {student.status === 'active' ? <>
      <IconAction label="Reset mật khẩu" onClick={() => onResetPassword(student.id)}><KeyIcon /></IconAction>
      <IconAction label="Lưu trữ tài khoản" tone="danger" onClick={() => onArchive(student.id)}><ArchiveIcon /></IconAction>
    </> : <IconAction label="Khôi phục tài khoản" onClick={() => onRestore(student.id)}><RestoreIcon /></IconAction>}
  </div>
}

function StudentDataTable({ students, showRank = false, onViewResults, onResetPassword, onArchive, onRestore }: {
  students: StudentRow[]
  showRank?: boolean
  onViewResults: (studentId: string) => void
  onResetPassword: (studentId: string) => void
  onArchive: (studentId: string) => void
  onRestore: (studentId: string) => void
}) {
  return <div className="management-student-data-table">
    <header><span>Họ tên</span><span>Tên đăng nhập</span><span>Lớp</span><span>Luyện tập trung bình</span><span>Kết quả kiểm tra</span><span>Thao tác</span></header>
    {students.map((student, index) => <article key={student.id}>
      <div data-label="Họ tên">{showRank && <b className="management-student-rank">#{index + 1}</b>}<span><strong>{student.name}</strong><small>{student.status === 'archived' ? 'Đã lưu trữ' : student.mustChangePassword ? 'Cần đổi mật khẩu' : 'Đang hoạt động'}</small></span></div>
      <div data-label="Tên đăng nhập"><strong>@{student.username}</strong></div>
      <div data-label="Lớp"><strong>{student.classroom?.name ?? 'Chưa xếp lớp'}</strong><small>{student.classroom ? `Khối ${student.classroom.gradeLevel ?? '—'} · ${student.classroom.academicYearLabel ?? 'Năm học hiện tại'}` : 'Cần phân lớp'}</small></div>
      <div data-label="Luyện tập trung bình"><strong className="is-score">{formatScore(student.averageScore10)}</strong><small>{student.completedQuizCount} nội dung có kết quả</small></div>
      <div data-label="Kết quả kiểm tra"><strong className="is-score">{formatScore(student.examAverageScore10)}</strong><small>{student.completedExamCount} bài đã nộp</small></div>
      <StudentActions student={student} onViewResults={onViewResults} onResetPassword={onResetPassword} onArchive={onArchive} onRestore={onRestore} />
    </article>)}
  </div>
}

export function TeacherStudentManagementView({ students, onViewResults, onResetPassword, onArchive, onRestore }: {
  students: StudentRow[]
  onViewResults: (studentId: string) => void
  onResetPassword: (studentId: string) => void
  onArchive: (studentId: string) => void
  onRestore: (studentId: string) => void
}) {
  const [view, setView] = useState<StudentView>('all')
  const [query, setQuery] = useState('')
  const [accountStatus, setAccountStatus] = useState<'active' | 'archived' | 'all'>('active')
  const [sort, setSort] = useState<StudentSort>('practice')
  const [exams, setExams] = useState<ExamSummary[]>([])
  const [examsLoading, setExamsLoading] = useState(false)
  const [examError, setExamError] = useState<string | null>(null)
  const [selectedExamId, setSelectedExamId] = useState('')
  const [examDetail, setExamDetail] = useState<ExamDetail | null>(null)
  const [examDetailLoading, setExamDetailLoading] = useState(false)
  const [examListRetry, setExamListRetry] = useState(0)
  const [examDetailRetry, setExamDetailRetry] = useState(0)

  const filteredStudents = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('vi-VN')
    return students.filter((student) => {
      if (accountStatus !== 'all' && student.status !== accountStatus) return false
      if (!normalizedQuery) return true
      return `${student.name} ${student.username} ${student.classroom?.name ?? ''}`.toLocaleLowerCase('vi-VN').includes(normalizedQuery)
    })
  }, [accountStatus, query, students])

  const allStudents = useMemo(() => [...filteredStudents].sort((left, right) => compareVietnamese(left.name, right.name)), [filteredStudents])
  const classGroups = useMemo(() => {
    const groups = new Map<string, { id: string; name: string; gradeLevel: number | null; students: StudentRow[] }>()
    for (const student of filteredStudents) {
      const key = student.classroom?.id ?? 'unassigned'
      const group = groups.get(key) ?? {
        id: key,
        name: student.classroom?.name ?? 'Chưa xếp lớp',
        gradeLevel: student.classroom?.gradeLevel ?? null,
        students: [],
      }
      group.students.push(student)
      groups.set(key, group)
    }
    const result = [...groups.values()].sort((left, right) => {
      if (left.id === 'unassigned') return 1
      if (right.id === 'unassigned') return -1
      return (left.gradeLevel ?? 99) - (right.gradeLevel ?? 99) || compareVietnamese(left.name, right.name)
    })
    for (const group of result) {
      group.students.sort((left, right) => {
        if (sort === 'practice') return (right.averageScore10 ?? -1) - (left.averageScore10 ?? -1) || compareVietnamese(left.name, right.name)
        return compareVietnamese(left.name, right.name)
      })
    }
    return result
  }, [filteredStudents, sort])

  useEffect(() => {
    if (view !== 'exam') return
    let cancelled = false
    setExamsLoading(true)
    setExamError(null)
    void fetch('/api/management/exams', { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(data.error ?? 'Chưa tải được bài kiểm tra.')
        if (cancelled) return
        const nextExams = (data.exams ?? []) as ExamSummary[]
        setExams(nextExams)
        setSelectedExamId((current) => nextExams.some((exam) => exam.id === current) ? current : nextExams[0]?.id || '')
      })
      .catch((reason) => { if (!cancelled) setExamError(reason instanceof Error ? reason.message : 'Chưa tải được bài kiểm tra.') })
      .finally(() => { if (!cancelled) setExamsLoading(false) })
    return () => { cancelled = true }
  }, [examListRetry, view])

  const selectedExam = exams.find((exam) => exam.id === selectedExamId) ?? null
  useEffect(() => {
    if (view !== 'exam' || !selectedExam) {
      setExamDetail(null)
      return
    }
    let cancelled = false
    setExamDetailLoading(true)
    setExamError(null)
    void fetch(`/api/management/classrooms/${selectedExam.classroomId}/exams/${selectedExam.id}`, { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(data.error ?? 'Chưa tải được kết quả bài kiểm tra.')
        if (!cancelled) setExamDetail(data as ExamDetail)
      })
      .catch((reason) => { if (!cancelled) { setExamDetail(null); setExamError(reason instanceof Error ? reason.message : 'Chưa tải được kết quả bài kiểm tra.') } })
      .finally(() => { if (!cancelled) setExamDetailLoading(false) })
    return () => { cancelled = true }
  }, [examDetailRetry, selectedExam, view])

  const currentExamDetail = examDetail?.exam.id === selectedExamId ? examDetail : null

  const filteredRoster = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('vi-VN')
    const roster = currentExamDetail?.roster ?? []
    if (!normalizedQuery) return roster
    return roster.filter((row) => `${row.name} ${row.username}`.toLocaleLowerCase('vi-VN').includes(normalizedQuery))
  }, [currentExamDetail?.roster, query])
  const submittedRows = currentExamDetail?.roster.filter((row) => row.submission) ?? []
  const activeRows = currentExamDetail?.roster.filter((row) => !row.submission && row.session?.status === 'active') ?? []
  const scoreRows = submittedRows.filter((row) => row.submission && row.submission.total > 0)
  const currentExamAverageScore10 = scoreRows.length === 0
    ? null
    : Math.round(scoreRows.reduce((sum, row) => sum + row.submission!.score / row.submission!.total * 10, 0) / scoreRows.length * 10) / 10
  const currentExamStatus = currentExamDetail?.exam.status ?? selectedExam?.status ?? null

  return <section className="management-student-workspace">
    <nav className="management-student-tabs" aria-label="Cách theo dõi học sinh">
      <button type="button" role="tab" aria-selected={view === 'all'} className={view === 'all' ? 'is-active' : ''} onClick={() => { setView('all'); setQuery('') }}>Tất cả học sinh <span>{students.filter((student) => student.status === 'active').length}</span></button>
      <button type="button" role="tab" aria-selected={view === 'classroom'} className={view === 'classroom' ? 'is-active' : ''} onClick={() => { setView('classroom'); setQuery('') }}>Theo lớp</button>
      <button type="button" role="tab" aria-selected={view === 'exam'} className={view === 'exam' ? 'is-active' : ''} onClick={() => { setView('exam'); setQuery('') }}>Theo kết quả kiểm tra</button>
    </nav>

    <div className="management-student-toolbar">
      <label className="management-student-search"><span>Tìm học sinh</span><div><SearchIcon /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={view === 'exam' ? 'Tìm trong danh sách thi' : 'Tên hoặc tên đăng nhập'} /></div></label>
      {view !== 'exam' && <label><span>Trạng thái</span><select value={accountStatus} onChange={(event) => setAccountStatus(event.target.value as typeof accountStatus)}><option value="active">Đang hoạt động</option><option value="all">Tất cả</option><option value="archived">Đã lưu trữ</option></select></label>}
      {view === 'classroom' && <label><span>Sắp xếp trong lớp</span><select value={sort} onChange={(event) => setSort(event.target.value as StudentSort)}><option value="practice">Xếp hạng theo điểm luyện tập</option><option value="name">Theo họ tên</option></select></label>}
      {view === 'exam' && <label className="is-exam-picker"><span>Bài kiểm tra</span><select value={selectedExamId} onChange={(event) => { setSelectedExamId(event.target.value); setExamDetail(null); setExamError(null) }} disabled={examsLoading || exams.length === 0}><option value="">{examsLoading ? 'Đang tải bài kiểm tra...' : 'Chọn bài kiểm tra'}</option>{exams.map((exam) => <option key={exam.id} value={exam.id}>{exam.classroomName} · {exam.title} · {examStatusLabel(exam.status)}</option>)}</select></label>}
      <p>{view === 'exam' ? `${filteredRoster.length} học sinh trong danh sách đang xem` : `${filteredStudents.length} học sinh phù hợp`}</p>
    </div>

    {view === 'all' && (allStudents.length > 0
      ? <StudentDataTable students={allStudents} onViewResults={onViewResults} onResetPassword={onResetPassword} onArchive={onArchive} onRestore={onRestore} />
      : <div className="management-empty-state"><strong>Không có học sinh phù hợp</strong><p>Thử thay đổi từ khóa hoặc trạng thái tài khoản.</p></div>)}

    {view === 'classroom' && <div className="management-student-class-groups">{classGroups.map((group) => <section key={group.id}>
      <header><div><span>{group.id === 'unassigned' ? 'Cần sắp xếp' : `Khối ${group.gradeLevel ?? '—'}`}</span><h2>{group.name}</h2></div><strong>{group.students.length} học sinh</strong></header>
      <StudentDataTable students={group.students} showRank={sort === 'practice'} onViewResults={onViewResults} onResetPassword={onResetPassword} onArchive={onArchive} onRestore={onRestore} />
    </section>)}{classGroups.length === 0 && <div className="management-empty-state"><strong>Không có lớp phù hợp</strong><p>Danh sách lớp sẽ xuất hiện khi có học sinh đúng bộ lọc.</p></div>}</div>}

    {view === 'exam' && <div className="management-student-exam-view">
      {examError && <p className="management-inline-error" role="alert">{examError}<button type="button" onClick={() => exams.length === 0 ? setExamListRetry((value) => value + 1) : setExamDetailRetry((value) => value + 1)}>Thử lại</button></p>}
      {examsLoading || examDetailLoading ? <div className="management-list-skeleton"><i /><i /><i /></div> : examError && (exams.length === 0 || !currentExamDetail) ? null : exams.length === 0 ? <div className="management-empty-state"><strong>Chưa có bài kiểm tra</strong><p>Tạo bài kiểm tra trong chi tiết một lớp, sau đó quay lại đây để theo dõi.</p></div> : currentExamDetail && selectedExam && currentExamStatus ? <>
        <header className="management-selected-exam-heading"><div><span>{selectedExam.classroomName} · {examStatusLabel(currentExamStatus)}</span><h2>{selectedExam.title}</h2><p>{selectedExam.questionCount} câu · {Math.round(selectedExam.durationSeconds / 60)} phút · {formatMoment(selectedExam.openAt)} → {formatMoment(selectedExam.closeAt)}</p></div></header>
        <section className="management-selected-exam-metrics"><div><span>Danh sách thi</span><strong>{currentExamDetail.roster.length}</strong></div><div><span>Đã nộp</span><strong>{submittedRows.length}</strong><small>{currentExamDetail.roster.length > 0 ? `${Math.round(submittedRows.length / currentExamDetail.roster.length * 100)}% hoàn thành` : 'Chưa chốt danh sách'}</small></div><div><span>Đang làm</span><strong>{activeRows.length}</strong></div><div><span>Điểm trung bình</span><strong>{formatScore(currentExamAverageScore10)}</strong></div></section>
        <div className="management-exam-student-table"><header><span>Học sinh</span><span>Tên đăng nhập</span><span>Trạng thái</span><span>Thời điểm</span><span>Kết quả</span><span>Thao tác</span></header>{filteredRoster.map((row) => <article key={row.studentId}><div data-label="Học sinh"><strong>{row.name}</strong></div><div data-label="Tên đăng nhập"><strong>@{row.username}</strong></div><div data-label="Trạng thái"><b>{studentExamState(row)}</b></div><div data-label="Thời điểm"><span>{row.submission ? formatMoment(row.submission.createdAt) : row.session?.startedAt ? `Bắt đầu ${formatMoment(row.session.startedAt)}` : '—'}</span></div><div data-label="Kết quả"><strong className="is-score">{row.submission ? `${row.submission.score}/${row.submission.total}` : '—'}</strong></div><div className="management-student-actions" data-label="Thao tác"><IconAction label="Xem hồ sơ học tập" onClick={() => onViewResults(row.studentId)}><DetailsIcon /></IconAction></div></article>)}{filteredRoster.length === 0 && <p>{currentExamDetail.roster.length === 0 ? 'Danh sách thi được chốt khi bài kiểm tra mở.' : 'Không có học sinh phù hợp từ khóa.'}</p>}</div>
      </> : null}
    </div>}
  </section>
}
