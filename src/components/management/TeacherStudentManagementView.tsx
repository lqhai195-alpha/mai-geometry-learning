'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Button, Dialog, Modal, ModalOverlay } from 'react-aria-components'

type StudentRow = {
  id: string
  name: string
  username: string
  status: string
  mustChangePassword: boolean
  teacherId: string | null
  teacherName: string | null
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
export type StudentManagementView = 'all' | 'classroom' | 'topic' | 'practice' | 'exam'
type StudentSort = 'practice' | 'name'
type ClassroomOption = {
  id: string
  name: string
  gradeLevel: number | null
  status: string
  currentTeacherId: string | null
}
type AnalyticsClassroom = {
  classroomId: string
  classroomName: string
  gradeLevel: number | null
  academicYearLabel: string | null
}
type AttemptSummary = {
  attemptCount: number
  latestScore: number | null
  latestTotal: number | null
  latestScore10: number | null
  bestScore10: number | null
  latestAt: number | null
}
type TopicAnalyticsRow = {
  studentId: string
  name: string
  username: string
  classroom: AnalyticsClassroom | null
  progress: { percent: number; status: string; currentStepId: string; lastActivityAt: number } | null
  practice: AttemptSummary
}
type PracticeAnalyticsRow = {
  studentId: string
  name: string
  username: string
  classroom: AnalyticsClassroom | null
  practice: AttemptSummary
}
type PracticeHistory = {
  student: { id: string; name: string; username: string }
  attempts: Array<{ id: string; shapeKey: string; score: number; total: number; createdAt: number }>
}

const LESSON_OPTIONS = [
  { key: 'rectangular_prism', label: 'Hình hộp chữ nhật', grade: 7 },
  { key: 'cube', label: 'Hình lập phương', grade: 7 },
  { key: 'triangular_prism', label: 'Hình lăng trụ đứng tam giác', grade: 7 },
  { key: 'quadrilateral_prism', label: 'Hình lăng trụ đứng tứ giác', grade: 7 },
  { key: 'triangular_pyramid', label: 'Hình chóp tam giác đều', grade: 8 },
  { key: 'square_pyramid', label: 'Hình chóp tứ giác đều', grade: 8 },
  { key: 'cylinder', label: 'Hình trụ', grade: 9 },
  { key: 'cone', label: 'Hình nón', grade: 9 },
  { key: 'sphere', label: 'Hình cầu', grade: 9 },
] as const

function SearchIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg> }
function DetailsIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V9M12 19V5M19 19v-7M3 19h18" /></svg> }
function KeyIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="12" r="4" /><path d="M12 12h8M17 12v3M20 12v2" /></svg> }
function ArchiveIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16v13H4V7ZM3 4h18v3H3V4Zm6 4h6" /></svg> }
function RestoreIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8V4M5 4h4M5.5 4.5A8 8 0 1 1 4 14M9 12h6" /></svg> }
function MoveClassIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h11M12 4l3 3-3 3M20 17H9M12 14l-3 3 3 3" /></svg> }
function EditIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 16.5-.8 3.3 3.3-.8L18 8.5 15.5 6 5 16.5ZM13.8 7.7l2.5 2.5" /></svg> }
function TransferIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h13M14 5l3 3-3 3M20 16H7M10 13l-3 3 3 3" /></svg> }
function DeleteIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13" /></svg> }
function HistoryIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8V4M5 4h4M5.5 4.5A8 8 0 1 1 4 14M9 12h3v-4" /></svg> }
function CloseIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg> }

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

function formatAttemptScore(attempt: AttemptSummary) {
  return attempt.latestScore === null || attempt.latestTotal === null ? '—' : `${attempt.latestScore}/${attempt.latestTotal}`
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

type StudentActionProps = {
  onViewResults: (studentId: string) => void
  onMoveClass: (student: StudentRow) => void
  onEdit?: (studentId: string) => void
  onTransferTeacher?: (studentId: string) => void
  onResetPassword: (studentId: string) => void
  onArchive: (studentId: string) => void
  onRestore: (studentId: string) => void
  onPurge?: (studentId: string) => void
}

function StudentActions({ student, ...actions }: StudentActionProps & { student: StudentRow }) {
  return <div className="management-student-actions" data-label="Thao tác">
    <IconAction label="Xem kết quả học tập" onClick={() => actions.onViewResults(student.id)}><DetailsIcon /></IconAction>
    {student.status === 'active' ? <>
      <IconAction label="Chuyển lớp" onClick={() => actions.onMoveClass(student)}><MoveClassIcon /></IconAction>
      {actions.onEdit && <IconAction label="Chỉnh sửa thông tin" onClick={() => actions.onEdit?.(student.id)}><EditIcon /></IconAction>}
      {actions.onTransferTeacher && <IconAction label="Chuyển giáo viên phụ trách" onClick={() => actions.onTransferTeacher?.(student.id)}><TransferIcon /></IconAction>}
      <IconAction label="Reset mật khẩu" onClick={() => actions.onResetPassword(student.id)}><KeyIcon /></IconAction>
      <IconAction label="Lưu trữ tài khoản" tone="danger" onClick={() => actions.onArchive(student.id)}><ArchiveIcon /></IconAction>
    </> : <>
      <IconAction label="Khôi phục tài khoản" onClick={() => actions.onRestore(student.id)}><RestoreIcon /></IconAction>
      {actions.onPurge && <IconAction label="Xóa dữ liệu vĩnh viễn" tone="danger" onClick={() => actions.onPurge?.(student.id)}><DeleteIcon /></IconAction>}
    </>}
  </div>
}

function StudentDataTable({ students, showRank = false, actions }: {
  students: StudentRow[]
  showRank?: boolean
  actions: StudentActionProps
}) {
  return <div className="management-student-data-table">
    <header><span>Họ tên</span><span>Tên đăng nhập</span><span>Lớp</span><span>Luyện tập trung bình</span><span>Kết quả kiểm tra</span><span>Thao tác</span></header>
    {students.map((student, index) => <article key={student.id}>
      <div data-label="Họ tên">{showRank && <b className="management-student-rank">#{index + 1}</b>}<span><strong>{student.name}</strong><small>{student.status === 'archived' ? 'Đã lưu trữ' : student.mustChangePassword ? 'Cần đổi mật khẩu' : 'Đang hoạt động'}</small></span></div>
      <div data-label="Tên đăng nhập"><strong>@{student.username}</strong></div>
      <div data-label="Lớp"><strong>{student.classroom?.name ?? 'Chưa xếp lớp'}</strong><small>{student.classroom ? `Khối ${student.classroom.gradeLevel ?? '—'} · ${student.classroom.academicYearLabel ?? 'Năm học hiện tại'}` : 'Cần phân lớp'}{student.teacherName ? ` · ${student.teacherName}` : ''}</small></div>
      <div data-label="Luyện tập trung bình"><strong className="is-score">{formatScore(student.averageScore10)}</strong><small>{student.completedQuizCount} nội dung có kết quả</small></div>
      <div data-label="Kết quả kiểm tra"><strong className="is-score">{formatScore(student.examAverageScore10)}</strong><small>{student.completedExamCount} bài đã nộp</small></div>
      <StudentActions student={student} {...actions} />
    </article>)}
  </div>
}

export function TeacherStudentManagementView({
  role,
  students,
  classrooms,
  initialView = 'all',
  onViewResults,
  onEdit,
  onTransferTeacher,
  onResetPassword,
  onArchive,
  onRestore,
  onPurge,
  onDataChanged,
}: {
  role: 'admin' | 'teacher'
  students: StudentRow[]
  classrooms: ClassroomOption[]
  initialView?: StudentManagementView
  onViewResults: (studentId: string) => void
  onEdit?: (studentId: string) => void
  onTransferTeacher?: (studentId: string) => void
  onResetPassword: (studentId: string) => void
  onArchive: (studentId: string) => void
  onRestore: (studentId: string) => void
  onPurge?: (studentId: string) => void
  onDataChanged: () => Promise<void>
}) {
  const [view, setView] = useState<StudentManagementView>(initialView)
  const [query, setQuery] = useState('')
  const [accountStatus, setAccountStatus] = useState<'active' | 'archived' | 'all'>('active')
  const [selectedTeacherId, setSelectedTeacherId] = useState('all')
  const [resultLevel, setResultLevel] = useState<'all' | 'none' | 'support' | 'steady' | 'strong'>('all')
  const [sort, setSort] = useState<StudentSort>('practice')
  const [selectedClassroomId, setSelectedClassroomId] = useState('all')
  const [selectedLessonKey, setSelectedLessonKey] = useState<(typeof LESSON_OPTIONS)[number]['key']>('cube')
  const [analyticsRows, setAnalyticsRows] = useState<Array<TopicAnalyticsRow | PracticeAnalyticsRow>>([])
  const [analyticsLoading, setAnalyticsLoading] = useState(false)
  const [analyticsError, setAnalyticsError] = useState<string | null>(null)
  const [analyticsRetry, setAnalyticsRetry] = useState(0)
  const [exams, setExams] = useState<ExamSummary[]>([])
  const [examsLoading, setExamsLoading] = useState(false)
  const [examError, setExamError] = useState<string | null>(null)
  const [selectedExamId, setSelectedExamId] = useState('')
  const [examDetail, setExamDetail] = useState<ExamDetail | null>(null)
  const [examDetailLoading, setExamDetailLoading] = useState(false)
  const [examListRetry, setExamListRetry] = useState(0)
  const [examDetailRetry, setExamDetailRetry] = useState(0)
  const [moveTarget, setMoveTarget] = useState<StudentRow | null>(null)
  const [moveClassroomId, setMoveClassroomId] = useState('')
  const [moveBusy, setMoveBusy] = useState(false)
  const [moveError, setMoveError] = useState<string | null>(null)
  const [historyTarget, setHistoryTarget] = useState<PracticeAnalyticsRow | null>(null)
  const [practiceHistory, setPracticeHistory] = useState<PracticeHistory | null>(null)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)

  useEffect(() => { setView(initialView); setQuery('') }, [initialView])

  const filteredStudents = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('vi-VN')
    return students.filter((student) => {
      if (accountStatus !== 'all' && student.status !== accountStatus) return false
      if (view === 'all' && role === 'admin' && selectedTeacherId !== 'all' && student.teacherId !== selectedTeacherId) return false
      if (view === 'all' && role === 'admin' && resultLevel !== 'all') {
        if (resultLevel === 'none' && student.averageScore10 !== null) return false
        if (resultLevel === 'support' && (student.averageScore10 === null || student.averageScore10 >= 5)) return false
        if (resultLevel === 'steady' && (student.averageScore10 === null || student.averageScore10 < 5 || student.averageScore10 >= 8)) return false
        if (resultLevel === 'strong' && (student.averageScore10 === null || student.averageScore10 < 8)) return false
      }
      if (!normalizedQuery) return true
      return `${student.name} ${student.username} ${student.classroom?.name ?? ''}`.toLocaleLowerCase('vi-VN').includes(normalizedQuery)
    })
  }, [accountStatus, query, resultLevel, role, selectedTeacherId, students, view])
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
    const groups = new Map<string, { id: string; name: string; gradeLevel: number | null; students: StudentRow[] }>()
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

  useEffect(() => {
    if (view !== 'topic' && view !== 'practice') return
    let cancelled = false
    setAnalyticsLoading(true)
    setAnalyticsError(null)
    const params = new URLSearchParams({ view, classroomId: selectedClassroomId })
    if (view === 'topic') params.set('lessonKey', selectedLessonKey)
    void fetch(`/api/management/student-learning-analytics?${params}`, { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(data.error ?? 'Chưa tải được thống kê học tập.')
        if (!cancelled) setAnalyticsRows(data.analytics?.rows ?? [])
      })
      .catch((reason) => { if (!cancelled) { setAnalyticsRows([]); setAnalyticsError(reason instanceof Error ? reason.message : 'Chưa tải được thống kê học tập.') } })
      .finally(() => { if (!cancelled) setAnalyticsLoading(false) })
    return () => { cancelled = true }
  }, [analyticsRetry, selectedClassroomId, selectedLessonKey, view])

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
    if (view !== 'exam' || !selectedExam) { setExamDetail(null); return }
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
  const normalizedQuery = query.trim().toLocaleLowerCase('vi-VN')
  const filteredAnalyticsRows = analyticsRows.filter((row) => !normalizedQuery || `${row.name} ${row.username} ${row.classroom?.classroomName ?? ''}`.toLocaleLowerCase('vi-VN').includes(normalizedQuery))
  const filteredRoster = (currentExamDetail?.roster ?? []).filter((row) => !normalizedQuery || `${row.name} ${row.username}`.toLocaleLowerCase('vi-VN').includes(normalizedQuery))
  const submittedRows = currentExamDetail?.roster.filter((row) => row.submission) ?? []
  const activeRows = currentExamDetail?.roster.filter((row) => !row.submission && row.session?.status === 'active') ?? []
  const scoreRows = submittedRows.filter((row) => row.submission && row.submission.total > 0)
  const currentExamAverageScore10 = scoreRows.length === 0 ? null : Math.round(scoreRows.reduce((sum, row) => sum + row.submission!.score / row.submission!.total * 10, 0) / scoreRows.length * 10) / 10
  const currentExamStatus = currentExamDetail?.exam.status ?? selectedExam?.status ?? null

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
      if (view === 'topic' || view === 'practice') setAnalyticsRetry((value) => value + 1)
    } catch (reason) {
      setMoveError(reason instanceof Error ? reason.message : 'Chưa chuyển được lớp cho học sinh.')
    } finally { setMoveBusy(false) }
  }

  async function openPracticeHistory(row: PracticeAnalyticsRow) {
    setHistoryTarget(row)
    setPracticeHistory(null)
    setHistoryError(null)
    setHistoryLoading(true)
    try {
      const response = await fetch(`/api/management/students/${row.studentId}/practice-history`, { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tải được lịch sử luyện tập.')
      setPracticeHistory(data.history)
    } catch (reason) {
      setHistoryError(reason instanceof Error ? reason.message : 'Chưa tải được lịch sử luyện tập.')
    } finally { setHistoryLoading(false) }
  }

  return <section className="management-student-workspace">
    <nav className="management-student-tabs" aria-label="Cách theo dõi học sinh">
      <button type="button" role="tab" aria-selected={view === 'all'} className={view === 'all' ? 'is-active' : ''} onClick={() => { setView('all'); setQuery('') }}>Tất cả học sinh <span>{students.filter((student) => student.status === 'active').length}</span></button>
      <button type="button" role="tab" aria-selected={view === 'classroom'} className={view === 'classroom' ? 'is-active' : ''} onClick={() => { setView('classroom'); setQuery('') }}>Theo lớp</button>
      <button type="button" role="tab" aria-selected={view === 'topic'} className={view === 'topic' ? 'is-active' : ''} onClick={() => { setView('topic'); setQuery('') }}>Theo chủ đề</button>
      <button type="button" role="tab" aria-selected={view === 'practice'} className={view === 'practice' ? 'is-active' : ''} onClick={() => { setView('practice'); setQuery('') }}>Theo luyện tập</button>
      <button type="button" role="tab" aria-selected={view === 'exam'} className={view === 'exam' ? 'is-active' : ''} onClick={() => { setView('exam'); setQuery('') }}>Theo kết quả kiểm tra</button>
    </nav>

    <div className={`management-student-toolbar ${view === 'classroom' || view === 'topic' || view === 'practice' || (view === 'all' && role === 'admin') ? 'is-filtered' : ''}`}>
      <label className="management-student-search"><span>Tìm học sinh</span><div><SearchIcon /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={view === 'exam' ? 'Tìm trong danh sách thi' : 'Tên hoặc tên đăng nhập'} /></div></label>
      {(view === 'all' || view === 'classroom') && <label><span>Trạng thái</span><select value={accountStatus} onChange={(event) => setAccountStatus(event.target.value as typeof accountStatus)}><option value="active">Đang hoạt động</option><option value="all">Tất cả</option><option value="archived">Đã lưu trữ</option></select></label>}
      {view === 'all' && role === 'admin' && <label><span>Giáo viên phụ trách</span><select value={selectedTeacherId} onChange={(event) => setSelectedTeacherId(event.target.value)}><option value="all">Tất cả giáo viên</option>{teacherOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>}
      {view === 'all' && role === 'admin' && <label><span>Mức kết quả</span><select value={resultLevel} onChange={(event) => setResultLevel(event.target.value as typeof resultLevel)}><option value="all">Tất cả kết quả</option><option value="none">Chưa có điểm</option><option value="support">Cần hỗ trợ · dưới 5</option><option value="steady">Đang tiến bộ · 5 đến dưới 8</option><option value="strong">Nắm chắc · từ 8</option></select></label>}
      {(view === 'classroom' || view === 'topic' || view === 'practice') && <label><span>Lớp</span><select value={selectedClassroomId} onChange={(event) => setSelectedClassroomId(event.target.value)}><option value="all">Tất cả lớp</option>{classroomOptions.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name}</option>)}{hasUnassignedStudents && <option value="unassigned">Chưa xếp lớp</option>}</select></label>}
      {view === 'classroom' && <label><span>Sắp xếp trong lớp</span><select value={sort} onChange={(event) => setSort(event.target.value as StudentSort)}><option value="practice">Xếp hạng theo điểm luyện tập</option><option value="name">Theo họ tên</option></select></label>}
      {view === 'topic' && <label className="is-topic-picker"><span>Hình khối</span><select value={selectedLessonKey} onChange={(event) => setSelectedLessonKey(event.target.value as typeof selectedLessonKey)}>{LESSON_OPTIONS.map((lesson) => <option key={lesson.key} value={lesson.key}>Khối {lesson.grade} · {lesson.label}</option>)}</select></label>}
      {view === 'exam' && <label className="is-exam-picker"><span>Bài kiểm tra</span><select value={selectedExamId} onChange={(event) => { setSelectedExamId(event.target.value); setExamDetail(null); setExamError(null) }} disabled={examsLoading || exams.length === 0}><option value="">{examsLoading ? 'Đang tải bài kiểm tra...' : 'Chọn bài kiểm tra'}</option>{exams.map((exam) => <option key={exam.id} value={exam.id}>{exam.classroomName} · {exam.title} · {examStatusLabel(exam.status)}</option>)}</select></label>}
      <p>{view === 'exam' ? `${filteredRoster.length} học sinh trong danh sách đang xem` : view === 'topic' || view === 'practice' ? `${filteredAnalyticsRows.length} học sinh trong phạm vi` : `${view === 'classroom' ? classroomStudents.length : filteredStudents.length} học sinh phù hợp`}</p>
    </div>

    {view === 'all' && (allStudents.length > 0 ? <StudentDataTable students={allStudents} actions={studentActions} /> : <div className="management-empty-state"><strong>Không có học sinh phù hợp</strong><p>Thử thay đổi từ khóa hoặc trạng thái tài khoản.</p></div>)}

    {view === 'classroom' && <div className="management-student-class-groups">{classGroups.map((group) => <section key={group.id}><header><div><span>{group.id === 'unassigned' ? 'Cần sắp xếp' : `Khối ${group.gradeLevel ?? '—'}`}</span><h2>{group.name}</h2></div><strong>{group.students.length} học sinh</strong></header><StudentDataTable students={group.students} showRank={sort === 'practice'} actions={studentActions} /></section>)}{classGroups.length === 0 && <div className="management-empty-state"><strong>Không có học sinh phù hợp</strong><p>Thử chọn lớp khác hoặc thay đổi từ khóa và trạng thái tài khoản.</p></div>}</div>}

    {(view === 'topic' || view === 'practice') && <div className="management-learning-analytics-view">
      {analyticsError && <p className="management-inline-error" role="alert">{analyticsError}<button type="button" onClick={() => setAnalyticsRetry((value) => value + 1)}>Thử lại</button></p>}
      {analyticsLoading ? <div className="management-list-skeleton"><i /><i /><i /></div> : !analyticsError && filteredAnalyticsRows.length === 0 ? <div className="management-empty-state"><strong>Chưa có học sinh trong phạm vi này</strong><p>Thử chọn lớp khác hoặc xóa từ khóa tìm kiếm.</p></div> : view === 'topic' ? <div className="management-learning-analytics-table is-topic"><header><span>Học sinh</span><span>Lớp</span><span>Quá trình học</span><span>Luyện trong bài</span><span>Số lần luyện</span><span>Thao tác</span></header>{(filteredAnalyticsRows as TopicAnalyticsRow[]).map((row) => <article key={row.studentId}><div data-label="Học sinh"><strong>{row.name}</strong><small>@{row.username}</small></div><div data-label="Lớp"><strong>{row.classroom?.classroomName ?? 'Chưa xếp lớp'}</strong><small>{row.classroom ? `Khối ${row.classroom.gradeLevel ?? '—'}` : 'Cần phân lớp'}</small></div><div data-label="Quá trình học" className="management-topic-progress"><strong>{row.progress?.percent ?? 0}%</strong><progress value={row.progress?.percent ?? 0} max={100} /><small>{row.progress?.status === 'completed' ? 'Đã hoàn thành' : row.progress ? `Hoạt động ${formatMoment(row.progress.lastActivityAt)}` : 'Chưa bắt đầu'}</small></div><div data-label="Luyện trong bài"><strong className="is-score">{formatAttemptScore(row.practice)}</strong><small>{row.practice.latestAt ? `Lần gần nhất ${formatMoment(row.practice.latestAt)}` : 'Chưa có kết quả'}</small></div><div data-label="Số lần luyện"><strong>{row.practice.attemptCount}</strong><small>{row.practice.bestScore10 === null ? 'Chưa có dữ liệu' : `Cao nhất ${formatScore(row.practice.bestScore10)}`}</small></div><div className="management-student-actions" data-label="Thao tác"><IconAction label="Xem hồ sơ học tập" onClick={() => onViewResults(row.studentId)}><DetailsIcon /></IconAction></div></article>)}</div> : <div className="management-learning-analytics-table is-practice"><header><span>Học sinh</span><span>Lớp</span><span>Số lượt tự luyện</span><span>Kết quả gần nhất</span><span>Kết quả tốt nhất</span><span>Thao tác</span></header>{(filteredAnalyticsRows as PracticeAnalyticsRow[]).map((row) => <article key={row.studentId}><div data-label="Học sinh"><strong>{row.name}</strong><small>@{row.username}</small></div><div data-label="Lớp"><strong>{row.classroom?.classroomName ?? 'Chưa xếp lớp'}</strong><small>{row.classroom ? `Khối ${row.classroom.gradeLevel ?? '—'}` : 'Cần phân lớp'}</small></div><div data-label="Số lượt tự luyện"><strong>{row.practice.attemptCount}</strong><small>Không giới hạn thời gian</small></div><div data-label="Kết quả gần nhất"><strong className="is-score">{formatAttemptScore(row.practice)}</strong><small>{row.practice.latestAt ? formatMoment(row.practice.latestAt) : 'Chưa tự luyện'}</small></div><div data-label="Kết quả tốt nhất"><strong className="is-score">{formatScore(row.practice.bestScore10)}</strong></div><div className="management-student-actions" data-label="Thao tác"><IconAction label="Xem lịch sử tự luyện" onClick={() => void openPracticeHistory(row)}><HistoryIcon /></IconAction><IconAction label="Xem hồ sơ học tập" onClick={() => onViewResults(row.studentId)}><DetailsIcon /></IconAction></div></article>)}</div>}
    </div>}

    {view === 'exam' && <div className="management-student-exam-view">
      {examError && <p className="management-inline-error" role="alert">{examError}<button type="button" onClick={() => exams.length === 0 ? setExamListRetry((value) => value + 1) : setExamDetailRetry((value) => value + 1)}>Thử lại</button></p>}
      {examsLoading || examDetailLoading ? <div className="management-list-skeleton"><i /><i /><i /></div> : examError && (exams.length === 0 || !currentExamDetail) ? null : exams.length === 0 ? <div className="management-empty-state"><strong>Chưa có bài kiểm tra</strong><p>Tạo bài kiểm tra trong chi tiết một lớp, sau đó quay lại đây để theo dõi.</p></div> : currentExamDetail && selectedExam && currentExamStatus ? <><header className="management-selected-exam-heading"><div><span>{selectedExam.classroomName} · {examStatusLabel(currentExamStatus)}</span><h2>{selectedExam.title}</h2><p>{selectedExam.questionCount} câu · {Math.round(selectedExam.durationSeconds / 60)} phút · {formatMoment(selectedExam.openAt)} → {formatMoment(selectedExam.closeAt)}</p></div></header><section className="management-selected-exam-metrics"><div><span>Danh sách thi</span><strong>{currentExamDetail.roster.length}</strong></div><div><span>Đã nộp</span><strong>{submittedRows.length}</strong><small>{currentExamDetail.roster.length > 0 ? `${Math.round(submittedRows.length / currentExamDetail.roster.length * 100)}% hoàn thành` : 'Chưa chốt danh sách'}</small></div><div><span>Đang làm</span><strong>{activeRows.length}</strong></div><div><span>Điểm trung bình</span><strong>{formatScore(currentExamAverageScore10)}</strong></div></section><div className="management-exam-student-table"><header><span>Học sinh</span><span>Tên đăng nhập</span><span>Trạng thái</span><span>Thời điểm</span><span>Kết quả</span><span>Thao tác</span></header>{filteredRoster.map((row) => <article key={row.studentId}><div data-label="Học sinh"><strong>{row.name}</strong></div><div data-label="Tên đăng nhập"><strong>@{row.username}</strong></div><div data-label="Trạng thái"><b>{studentExamState(row)}</b></div><div data-label="Thời điểm"><span>{row.submission ? formatMoment(row.submission.createdAt) : row.session?.startedAt ? `Bắt đầu ${formatMoment(row.session.startedAt)}` : '—'}</span></div><div data-label="Kết quả"><strong className="is-score">{row.submission ? `${row.submission.score}/${row.submission.total}` : '—'}</strong></div><div className="management-student-actions" data-label="Thao tác"><IconAction label="Xem hồ sơ học tập" onClick={() => onViewResults(row.studentId)}><DetailsIcon /></IconAction></div></article>)}{filteredRoster.length === 0 && <p>{currentExamDetail.roster.length === 0 ? 'Danh sách thi được chốt khi bài kiểm tra mở.' : 'Không có học sinh phù hợp từ khóa.'}</p>}</div></> : null}
    </div>}

    {moveTarget && <ModalOverlay isOpen isDismissable className="learning-admin-modal-overlay" onOpenChange={(open) => { if (!open && !moveBusy) setMoveTarget(null) }}><Modal className="learning-admin-modal is-confirm"><Dialog aria-label="Chuyển lớp cho học sinh"><section className="management-compact-dialog"><header><div><span>Sắp xếp lớp học</span><h2>Chuyển lớp cho {moveTarget.name}</h2><p>Lớp hiện tại: <b>{moveTarget.classroom?.name ?? 'Chưa xếp lớp'}</b>. Kết quả và lịch sử học tập được giữ nguyên.</p></div><Button className="learning-admin-modal-close" onPress={() => setMoveTarget(null)} aria-label="Đóng"><CloseIcon /></Button></header><label><span>Lớp mới</span><select value={moveClassroomId} onChange={(event) => setMoveClassroomId(event.target.value)} disabled={moveBusy || moveClassOptions.length === 0}><option value="">Chọn lớp đích</option>{moveClassOptions.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name} · Khối {classroom.gradeLevel ?? '—'}</option>)}</select></label>{moveClassOptions.length === 0 && <p className="management-dialog-note">Giáo viên phụ trách chưa có lớp active khác để chuyển.</p>}{moveError && <p className="learning-admin-modal-error" role="alert">{moveError}</p>}<footer><button type="button" className="is-secondary" disabled={moveBusy} onClick={() => setMoveTarget(null)}>Hủy</button><button type="button" disabled={moveBusy || !moveClassroomId} onClick={() => void submitMoveClass()}>{moveBusy ? 'Đang chuyển...' : 'Xác nhận chuyển lớp'}</button></footer></section></Dialog></Modal></ModalOverlay>}

    {historyTarget && <ModalOverlay isOpen isDismissable className="learning-admin-modal-overlay" onOpenChange={(open) => { if (!open) setHistoryTarget(null) }}><Modal className="learning-admin-modal is-practice-history"><Dialog aria-label="Lịch sử tự luyện"><section className="management-compact-dialog"><header><div><span>Lịch sử tự luyện</span><h2>{historyTarget.name}</h2><p>Mỗi dòng là một lượt tự luyện độc lập, không trộn với bài luyện trong chuỗi bài học.</p></div><Button className="learning-admin-modal-close" onPress={() => setHistoryTarget(null)} aria-label="Đóng"><CloseIcon /></Button></header>{historyLoading ? <div className="management-list-skeleton"><i /><i /><i /></div> : historyError ? <p className="learning-admin-modal-error" role="alert">{historyError}</p> : <div className="management-practice-history-list">{practiceHistory?.attempts.map((attempt) => <article key={attempt.id}><div><strong>{LESSON_OPTIONS.find((lesson) => lesson.key === attempt.shapeKey)?.label ?? attempt.shapeKey}</strong><small>{formatMoment(attempt.createdAt)}</small></div><b>{attempt.score}/{attempt.total}</b></article>)}{practiceHistory?.attempts.length === 0 && <div className="management-empty-state"><strong>Chưa có lượt tự luyện</strong><p>Học sinh chưa hoàn thành đề nào tại trang Luyện tập.</p></div>}</div>}<footer><button type="button" className="is-secondary" onClick={() => setHistoryTarget(null)}>Đóng</button></footer></section></Dialog></Modal></ModalOverlay>}
  </section>
}
