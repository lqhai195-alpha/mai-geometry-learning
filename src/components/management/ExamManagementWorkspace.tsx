'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ClassroomExamManagement } from './ClassroomExamManagement'
import { ExamQuestionReview } from './ExamQuestionReview'
import type { AssessmentQuestion } from '@/modules/assessment/domain/question'
import {
  compareVietnamese,
  formatManagementMoment,
  formatManagementScore,
  type ManagedClassroomOption,
  type ManagedTeacherOption,
} from './managementWorkspaceModels'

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
type ExamDetail = { exam: ExamSummary; roster: ExamRosterRow[]; questions: AssessmentQuestion[]; serverNow: number }
type StatusFilter = 'all' | 'scheduled' | 'open' | 'closed' | 'completed'

function SearchIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg> }
function PlusIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg> }
function CloseIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg> }
function DetailsIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V9M12 19V5M19 19v-7M3 19h18" /></svg> }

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

function matchesStatus(status: ExamStatus, filter: StatusFilter) {
  if (filter === 'all') return !['cancelled', 'archived'].includes(status)
  if (filter === 'completed') return status === 'results_published'
  return status === filter
}

export function ExamManagementWorkspace({ role, classrooms, teachers, onViewResults }: {
  role: 'admin' | 'teacher'
  classrooms: ManagedClassroomOption[]
  teachers: ManagedTeacherOption[]
  onViewResults: (studentId: string) => void
}) {
  const [exams, setExams] = useState<ExamSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [teacherFilter, setTeacherFilter] = useState('all')
  const [classroomFilter, setClassroomFilter] = useState('all')
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null)
  const [detail, setDetail] = useState<ExamDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [createMode, setCreateMode] = useState(false)
  const [createClassroomId, setCreateClassroomId] = useState('')
  const [creationClassroomId, setCreationClassroomId] = useState<string | null>(null)

  const activeTeachers = useMemo(() => teachers.filter((teacher) => teacher.status === 'active'), [teachers])
  const activeClassrooms = useMemo(() => classrooms
    .filter((classroom) => classroom.status === 'active' && classroom.gradeLevel !== null && (teacherFilter === 'all' || classroom.currentTeacherId === teacherFilter))
    .sort((left, right) => (left.gradeLevel ?? 99) - (right.gradeLevel ?? 99) || compareVietnamese(left.name, right.name)), [classrooms, teacherFilter])

  useEffect(() => {
    if (classroomFilter === 'all' || activeClassrooms.some((classroom) => classroom.id === classroomFilter)) return
    setClassroomFilter('all')
  }, [activeClassrooms, classroomFilter])

  useEffect(() => {
    if (!createClassroomId || activeClassrooms.some((classroom) => classroom.id === createClassroomId)) return
    setCreateClassroomId('')
  }, [activeClassrooms, createClassroomId])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    void fetch('/api/management/exams', { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(data.error ?? 'Chưa tải được bài kiểm tra.')
        if (!cancelled) setExams(data.exams ?? [])
      })
      .catch((reason) => { if (!cancelled) { setExams([]); setError(reason instanceof Error ? reason.message : 'Chưa tải được bài kiểm tra.') } })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [retry])

  const classroomById = useMemo(() => new Map(classrooms.map((classroom) => [classroom.id, classroom])), [classrooms])
  const scopedExams = useMemo(() => exams.filter((exam) => {
    const classroom = classroomById.get(exam.classroomId)
    if (role === 'admin' && teacherFilter !== 'all' && classroom?.currentTeacherId !== teacherFilter) return false
    return classroomFilter === 'all' || exam.classroomId === classroomFilter
  }), [classroomById, classroomFilter, exams, role, teacherFilter])
  const filteredExams = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('vi-VN')
    return scopedExams.filter((exam) => {
      if (!matchesStatus(exam.status, statusFilter)) return false
      return !normalizedQuery || `${exam.title} ${exam.classroomName}`.toLocaleLowerCase('vi-VN').includes(normalizedQuery)
    }).sort((left, right) => {
      const priority = (status: ExamStatus) => status === 'open' ? 0 : status === 'closed' ? 1 : status === 'scheduled' ? 2 : 3
      return priority(left.status) - priority(right.status) || right.openAt - left.openAt
    })
  }, [query, scopedExams, statusFilter])

  const openCount = scopedExams.filter((exam) => exam.status === 'open').length
  const scheduledCount = scopedExams.filter((exam) => exam.status === 'scheduled').length
  const waitingCount = scopedExams.filter((exam) => exam.status === 'closed').length
  const submittedCount = scopedExams.reduce((sum, exam) => sum + exam.submissionCount, 0)

  async function openExam(examId: string) {
    const exam = exams.find((item) => item.id === examId)
    if (!exam) return
    setSelectedExamId(examId)
    setDetail(null)
    setDetailError(null)
    setDetailLoading(true)
    try {
      const response = await fetch(`/api/management/classrooms/${exam.classroomId}/exams/${examId}`, { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tải được chi tiết bài kiểm tra.')
      setDetail(data as ExamDetail)
    } catch (reason) {
      setDetailError(reason instanceof Error ? reason.message : 'Chưa tải được chi tiết bài kiểm tra.')
    } finally { setDetailLoading(false) }
  }

  const creationClassroom = creationClassroomId ? activeClassrooms.find((classroom) => classroom.id === creationClassroomId) ?? null : null
  if (creationClassroom && creationClassroom.gradeLevel !== null) {
    return <section className="management-exam-creation-workspace">
      <button type="button" className="management-workspace-back" onClick={() => { setCreationClassroomId(null); setCreateMode(false); setRetry((value) => value + 1) }}>← Trở lại danh sách bài kiểm tra</button>
      <div className="management-workspace-context"><span>Lớp đã chọn</span><strong>{creationClassroom.name}</strong><small>Khối {creationClassroom.gradeLevel} · {creationClassroom.activeStudentCount ?? 0} học sinh</small></div>
      <ClassroomExamManagement
        classroom={{ id: creationClassroom.id, name: creationClassroom.name, gradeLevel: creationClassroom.gradeLevel, status: creationClassroom.status, activeStudentCount: creationClassroom.activeStudentCount ?? 0 }}
        initialCreateOpen
      />
    </section>
  }

  if (selectedExamId) {
    const selected = detail?.exam ?? exams.find((exam) => exam.id === selectedExamId) ?? null
    const roster = detail?.roster ?? []
    const submitted = roster.filter((row) => row.submission)
    const active = roster.filter((row) => !row.submission && row.session?.status === 'active')
    const average = submitted.length === 0 ? null : Math.round(submitted.reduce((sum, row) => sum + row.submission!.score / row.submission!.total * 10, 0) / submitted.length * 10) / 10
    return <section className="management-exam-command-detail">
      <button type="button" className="management-workspace-back" onClick={() => { setSelectedExamId(null); setDetail(null); setDetailError(null) }}>← Danh sách bài kiểm tra</button>
      {selected && <header className="management-selected-exam-heading"><div><span>{selected.classroomName} · {examStatusLabel(selected.status)}</span><h2>{selected.title}</h2><p>{selected.questionCount} câu · {Math.round(selected.durationSeconds / 60)} phút · {formatManagementMoment(selected.openAt)} → {formatManagementMoment(selected.closeAt)}</p></div></header>}
      {detailError && <p className="management-inline-error" role="alert">{detailError}<button type="button" onClick={() => void openExam(selectedExamId)}>Thử lại</button></p>}
      {detailLoading ? <div className="management-list-skeleton"><i /><i /><i /></div> : detail && <>
        <details className="management-exam-review"><summary>Xem đề đã giao ({detail.questions.length} câu)</summary><p>Đề này được giữ nguyên cho cả lớp. Đáp án và lời giải chỉ hiển thị trong trang quản lý.</p><ExamQuestionReview questions={detail.questions} /></details>
        <section className="management-selected-exam-metrics"><div><span>Danh sách thi</span><strong>{roster.length}</strong></div><div><span>Đã nộp</span><strong>{submitted.length}</strong><small>{roster.length > 0 ? `${Math.round(submitted.length / roster.length * 100)}% hoàn thành` : 'Chưa chốt danh sách'}</small></div><div><span>Đang làm</span><strong>{active.length}</strong></div><div><span>Điểm trung bình</span><strong>{formatManagementScore(average)}</strong></div></section>
        <div className="management-exam-student-table"><header><span>Học sinh</span><span>Tên đăng nhập</span><span>Trạng thái</span><span>Thời điểm</span><span>Kết quả</span><span>Hồ sơ</span></header>{roster.map((row) => <article key={row.studentId}><div data-label="Học sinh"><strong>{row.name}</strong></div><div data-label="Tên đăng nhập"><strong>@{row.username}</strong></div><div data-label="Trạng thái"><b>{studentExamState(row)}</b></div><div data-label="Thời điểm"><span>{row.submission ? formatManagementMoment(row.submission.createdAt) : row.session?.startedAt ? `Bắt đầu ${formatManagementMoment(row.session.startedAt)}` : '—'}</span></div><div data-label="Kết quả"><strong className="is-score">{row.submission ? `${row.submission.score}/${row.submission.total}` : '—'}</strong></div><div className="management-student-actions" data-label="Hồ sơ"><button type="button" className="management-student-icon-action" aria-label={`Mở hồ sơ học tập của ${row.name}`} data-tooltip="Mở hồ sơ học tập" onClick={() => onViewResults(row.studentId)}><DetailsIcon /></button></div></article>)}{roster.length === 0 && <p>Danh sách thi sẽ được chốt khi bài kiểm tra mở.</p>}</div>
      </>}
    </section>
  }

  return <section className="management-exam-command-workspace">
    <section className="management-workspace-action-strip">
      <div><span>Vận hành bài kiểm tra</span><strong>Tạo đề trong đúng ngữ cảnh lớp học</strong><small>Chọn lớp trước để hệ thống áp dụng đúng khối, danh sách học sinh và ngân hàng câu hỏi.</small></div>
      <button type="button" onClick={() => setCreateMode((open) => !open)}>{createMode ? <CloseIcon /> : <PlusIcon />}{createMode ? 'Đóng' : 'Tạo bài kiểm tra'}</button>
    </section>

    {createMode && <section className="management-exam-class-picker"><div><span>Bước đầu tiên</span><h2>Chọn lớp tổ chức kiểm tra</h2><p>Đề, lịch thi và kết quả luôn thuộc một lớp cụ thể.</p></div>{role === 'admin' && <label><span>Giáo viên phụ trách</span><select value={teacherFilter} onChange={(event) => { setTeacherFilter(event.target.value); setCreateClassroomId('') }}><option value="all">Tất cả giáo viên</option>{activeTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select></label>}{activeClassrooms.length === 0 ? <div className="management-empty-state col-span-full" role="status"><strong>{teacherFilter === 'all' ? 'Chưa có lớp đang hoạt động để tổ chức kiểm tra.' : 'Giáo viên được chọn chưa có lớp đang hoạt động.'}</strong><p><Link className="font-semibold text-[var(--student-cobalt)] underline underline-offset-2" href="/management?section=classrooms">Mở quản lý lớp học để tạo hoặc kích hoạt lớp</Link>.</p></div> : <><label><span>Lớp học</span><select value={createClassroomId} onChange={(event) => setCreateClassroomId(event.target.value)}><option value="">Chọn lớp</option>{activeClassrooms.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name} · Khối {classroom.gradeLevel}</option>)}</select></label><button type="button" disabled={!createClassroomId} onClick={() => setCreationClassroomId(createClassroomId)}>Tiếp tục thiết lập đề</button></>}</section>}

    {!loading && !error && <section className="management-workspace-metrics" aria-label="Tổng quan bài kiểm tra"><div><span>Đang diễn ra</span><strong>{openCount}</strong><small>cần theo dõi trực tiếp</small></div><div><span>Sắp diễn ra</span><strong>{scheduledCount}</strong><small>đã lên lịch</small></div><div><span>Chờ công bố</span><strong>{waitingCount}</strong><small>đã đóng bài</small></div><div><span>Tổng lượt đã nộp</span><strong>{submittedCount}</strong><small>trên các bài kiểm tra</small></div></section>}

    <nav className="management-command-tabs" aria-label="Trạng thái bài kiểm tra">{([
      ['all', 'Đang vận hành'],
      ['open', 'Đang diễn ra'],
      ['scheduled', 'Sắp diễn ra'],
      ['closed', 'Chờ công bố'],
      ['completed', 'Đã kết thúc'],
    ] as Array<[StatusFilter, string]>).map(([value, label]) => <button key={value} type="button" className={statusFilter === value ? 'is-active' : ''} onClick={() => setStatusFilter(value)}>{label}</button>)}</nav>

    <div className="management-student-toolbar is-exam-command-toolbar">
      <label className="management-student-search"><span>Tìm bài kiểm tra</span><div><SearchIcon /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tên bài hoặc lớp" /></div></label>
      {role === 'admin' && <label><span>Giáo viên</span><select value={teacherFilter} onChange={(event) => { setTeacherFilter(event.target.value); setClassroomFilter('all') }}><option value="all">Tất cả giáo viên</option>{activeTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select></label>}
      <label><span>Lớp</span><select value={classroomFilter} onChange={(event) => setClassroomFilter(event.target.value)}><option value="all">Tất cả lớp</option>{activeClassrooms.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name}</option>)}</select></label>
      <p>{filteredExams.length} bài kiểm tra phù hợp</p>
    </div>

    {error && <p className="management-inline-error" role="alert">{error}<button type="button" onClick={() => setRetry((value) => value + 1)}>Thử lại</button></p>}
    {loading ? <div className="management-list-skeleton"><i /><i /><i /></div> : !error && (filteredExams.length === 0 ? <div className="management-empty-state"><strong>Chưa có bài kiểm tra phù hợp</strong><p>{activeClassrooms.length === 0 ? 'Cần có lớp đang hoạt động trước khi tạo bài kiểm tra.' : 'Thử đổi trạng thái, lớp hoặc tạo một bài kiểm tra mới.'}</p></div> : <div className="management-exam-command-table"><header><span>Bài kiểm tra</span><span>Thời gian</span><span>Tiến độ</span><span>Kết quả</span><span>Trạng thái</span><span /></header>{filteredExams.map((exam) => <article key={exam.id}><div data-label="Bài kiểm tra"><strong>{exam.title}</strong><small>{exam.classroomName} · {exam.questionCount} câu</small></div><div data-label="Thời gian"><strong>{Math.round(exam.durationSeconds / 60)} phút</strong><small>{formatManagementMoment(exam.openAt)}</small></div><div data-label="Tiến độ"><strong>{exam.submissionCount}/{exam.participantCount}</strong><small>học sinh đã nộp</small></div><div data-label="Kết quả"><strong className="is-score">{formatManagementScore(exam.averageScore10)}</strong></div><div data-label="Trạng thái"><em data-status={exam.status}>{examStatusLabel(exam.status)}</em></div><button type="button" onClick={() => void openExam(exam.id)}>Xem chi tiết →</button></article>)}</div>)}
  </section>
}
