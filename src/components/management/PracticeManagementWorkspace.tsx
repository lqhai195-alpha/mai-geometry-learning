'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Button, Dialog, Modal, ModalOverlay } from 'react-aria-components'
import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'
import {
  MANAGEMENT_LESSON_OPTIONS,
  compareVietnamese,
  formatAttemptScore,
  formatManagementMoment,
  formatManagementScore,
  type ManagedClassroomOption,
  type ManagedTeacherOption,
  type PracticeAnalyticsRow,
  type PracticeHistory,
} from './managementWorkspaceModels'

function SearchIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg> }
function HistoryIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8V4M5 4h4M5.5 4.5A8 8 0 1 1 4 14M9 12h3v-4" /></svg> }
function DetailsIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V9M12 19V5M19 19v-7M3 19h18" /></svg> }
function CloseIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg> }

function IconAction({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return <button type="button" className="management-student-icon-action" aria-label={label} data-tooltip={label} onClick={onClick}>{children}</button>
}

export function PracticeManagementWorkspace({ role, classrooms, teachers, onViewResults }: {
  role: 'admin' | 'teacher'
  classrooms: ManagedClassroomOption[]
  teachers: ManagedTeacherOption[]
  onViewResults: (studentId: string) => void
}) {
  const [query, setQuery] = useState('')
  const [selectedTeacherId, setSelectedTeacherId] = useState('all')
  const [selectedClassroomId, setSelectedClassroomId] = useState('all')
  const [selectedLessonKey, setSelectedLessonKey] = useState<'all' | CoreLessonKey>('all')
  const [resultLevel, setResultLevel] = useState<'all' | 'none' | 'support' | 'steady' | 'strong'>('all')
  const [rows, setRows] = useState<PracticeAnalyticsRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)
  const [historyTarget, setHistoryTarget] = useState<PracticeAnalyticsRow | null>(null)
  const [practiceHistory, setPracticeHistory] = useState<PracticeHistory | null>(null)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)

  const activeTeachers = useMemo(() => teachers.filter((teacher) => teacher.status === 'active'), [teachers])
  const activeClassrooms = useMemo(() => classrooms
    .filter((classroom) => classroom.status === 'active' && (selectedTeacherId === 'all' || classroom.currentTeacherId === selectedTeacherId))
    .sort((left, right) => (left.gradeLevel ?? 99) - (right.gradeLevel ?? 99) || compareVietnamese(left.name, right.name)), [classrooms, selectedTeacherId])

  useEffect(() => {
    if (selectedClassroomId === 'all' || selectedClassroomId === 'unassigned') return
    if (!activeClassrooms.some((classroom) => classroom.id === selectedClassroomId)) setSelectedClassroomId('all')
  }, [activeClassrooms, selectedClassroomId])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    const params = new URLSearchParams({ view: 'practice', classroomId: selectedClassroomId })
    if (selectedLessonKey !== 'all') params.set('lessonKey', selectedLessonKey)
    void fetch(`/api/management/student-learning-analytics?${params}`, { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(data.error ?? 'Chưa tải được kết quả tự luyện.')
        if (!cancelled) setRows(data.analytics?.rows ?? [])
      })
      .catch((reason) => { if (!cancelled) { setRows([]); setError(reason instanceof Error ? reason.message : 'Chưa tải được kết quả tự luyện.') } })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [retry, selectedClassroomId, selectedLessonKey])

  const filteredRows = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('vi-VN')
    return rows.filter((row) => {
      if (role === 'admin' && selectedTeacherId !== 'all' && row.teacherId !== selectedTeacherId) return false
      if (resultLevel === 'none' && row.practice.latestScore10 !== null) return false
      if (resultLevel === 'support' && (row.practice.latestScore10 === null || row.practice.latestScore10 >= 5)) return false
      if (resultLevel === 'steady' && (row.practice.latestScore10 === null || row.practice.latestScore10 < 5 || row.practice.latestScore10 >= 8)) return false
      if (resultLevel === 'strong' && (row.practice.latestScore10 === null || row.practice.latestScore10 < 8)) return false
      return !normalizedQuery || `${row.name} ${row.username} ${row.classroom?.classroomName ?? ''}`.toLocaleLowerCase('vi-VN').includes(normalizedQuery)
    }).sort((left, right) => (right.practice.latestAt ?? 0) - (left.practice.latestAt ?? 0) || compareVietnamese(left.name, right.name))
  }, [query, resultLevel, role, rows, selectedTeacherId])

  const learnersWithAttempts = filteredRows.filter((row) => row.practice.attemptCount > 0)
  const totalAttempts = learnersWithAttempts.reduce((sum, row) => sum + row.practice.attemptCount, 0)
  const latestScores = learnersWithAttempts.flatMap((row) => row.practice.latestScore10 === null ? [] : [row.practice.latestScore10])
  const averageLatestScore = latestScores.length === 0 ? null : Math.round(latestScores.reduce((sum, score) => sum + score, 0) / latestScores.length * 10) / 10
  const supportCount = filteredRows.filter((row) => row.practice.latestScore10 !== null && row.practice.latestScore10 < 5).length

  async function openPracticeHistory(row: PracticeAnalyticsRow) {
    setHistoryTarget(row)
    setPracticeHistory(null)
    setHistoryError(null)
    setHistoryLoading(true)
    try {
      const response = await fetch(`/api/management/students/${row.studentId}/practice-history`, { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tải được lịch sử tự luyện.')
      setPracticeHistory(data.history)
    } catch (reason) {
      setHistoryError(reason instanceof Error ? reason.message : 'Chưa tải được lịch sử tự luyện.')
    } finally { setHistoryLoading(false) }
  }

  const visibleHistoryAttempts = practiceHistory?.attempts.filter((attempt) => selectedLessonKey === 'all' || attempt.shapeKey === selectedLessonKey) ?? []

  return <section className="management-practice-workspace">
    <section className="management-workspace-metrics" aria-label="Tổng quan tự luyện">
      <div><span>Học sinh đã tự luyện</span><strong>{learnersWithAttempts.length}</strong><small>trong phạm vi đang lọc</small></div>
      <div><span>Tổng lượt hoàn thành</span><strong>{totalAttempts}</strong><small>không giới hạn thời gian</small></div>
      <div><span>Điểm gần nhất trung bình</span><strong>{formatManagementScore(averageLatestScore)}</strong><small>mỗi học sinh một kết quả gần nhất</small></div>
      <div><span>Cần hỗ trợ</span><strong>{supportCount}</strong><small>kết quả gần nhất dưới 5/10</small></div>
    </section>

    <div className="management-student-toolbar is-practice-toolbar">
      <label className="management-student-search"><span>Tìm học sinh</span><div><SearchIcon /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tên hoặc tên đăng nhập" /></div></label>
      {role === 'admin' && <label><span>Giáo viên</span><select value={selectedTeacherId} onChange={(event) => { setSelectedTeacherId(event.target.value); setSelectedClassroomId('all') }}><option value="all">Tất cả giáo viên</option>{activeTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select></label>}
      <label><span>Lớp</span><select value={selectedClassroomId} onChange={(event) => setSelectedClassroomId(event.target.value)}><option value="all">Tất cả lớp</option>{activeClassrooms.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name}</option>)}<option value="unassigned">Chưa xếp lớp</option></select></label>
      <label className="is-topic-picker"><span>Hình khối</span><select value={selectedLessonKey} onChange={(event) => setSelectedLessonKey(event.target.value as typeof selectedLessonKey)}><option value="all">Tất cả hình khối</option>{MANAGEMENT_LESSON_OPTIONS.map((lesson) => <option key={lesson.key} value={lesson.key}>Khối {lesson.grade} · {lesson.label}</option>)}</select></label>
      <label><span>Mức kết quả</span><select value={resultLevel} onChange={(event) => setResultLevel(event.target.value as typeof resultLevel)}><option value="all">Tất cả kết quả</option><option value="none">Chưa tự luyện</option><option value="support">Cần hỗ trợ · dưới 5</option><option value="steady">Đang tiến bộ · 5 đến dưới 8</option><option value="strong">Nắm chắc · từ 8</option></select></label>
      <p>{filteredRows.length} học sinh trong phạm vi</p>
    </div>

    {error && <p className="management-inline-error" role="alert">{error}<button type="button" onClick={() => setRetry((value) => value + 1)}>Thử lại</button></p>}
    {loading ? <div className="management-list-skeleton"><i /><i /><i /></div> : !error && filteredRows.length === 0 ? <div className="management-empty-state"><strong>Chưa có dữ liệu tự luyện phù hợp</strong><p>Thử thay đổi lớp, hình khối hoặc mức kết quả.</p></div> : <div className="management-learning-analytics-table is-practice"><header><span>Học sinh</span><span>Lớp</span><span>Số lượt tự luyện</span><span>Kết quả gần nhất</span><span>Kết quả tốt nhất</span><span>Thao tác</span></header>{filteredRows.map((row) => <article key={row.studentId}><div data-label="Học sinh"><strong>{row.name}</strong><small>@{row.username}</small></div><div data-label="Lớp"><strong>{row.classroom?.classroomName ?? 'Chưa xếp lớp'}</strong><small>{row.classroom ? `Khối ${row.classroom.gradeLevel ?? '—'}` : 'Cần phân lớp'}</small></div><div data-label="Số lượt tự luyện"><strong>{row.practice.attemptCount}</strong><small>không giới hạn thời gian</small></div><div data-label="Kết quả gần nhất"><strong className="is-score">{formatAttemptScore(row.practice)}</strong><small>{row.practice.latestAt ? formatManagementMoment(row.practice.latestAt) : 'Chưa tự luyện'}</small></div><div data-label="Kết quả tốt nhất"><strong className="is-score">{formatManagementScore(row.practice.bestScore10)}</strong></div><div className="management-student-actions" data-label="Thao tác"><IconAction label="Xem lịch sử tự luyện" onClick={() => void openPracticeHistory(row)}><HistoryIcon /></IconAction><IconAction label="Mở hồ sơ học tập" onClick={() => onViewResults(row.studentId)}><DetailsIcon /></IconAction></div></article>)}</div>}

    {historyTarget && <ModalOverlay isOpen isDismissable className="learning-admin-modal-overlay" onOpenChange={(open) => { if (!open) setHistoryTarget(null) }}><Modal className="learning-admin-modal is-practice-history"><Dialog aria-label="Lịch sử tự luyện"><section className="management-compact-dialog"><header><div><span>Lịch sử tự luyện</span><h2>{historyTarget.name}</h2><p>{selectedLessonKey === 'all' ? 'Mỗi dòng là một lượt tự luyện độc lập.' : `Đang lọc theo ${MANAGEMENT_LESSON_OPTIONS.find((lesson) => lesson.key === selectedLessonKey)?.label ?? 'hình khối đã chọn'}.`}</p></div><Button className="learning-admin-modal-close" onPress={() => setHistoryTarget(null)} aria-label="Đóng"><CloseIcon /></Button></header>{historyLoading ? <div className="management-list-skeleton"><i /><i /><i /></div> : historyError ? <p className="learning-admin-modal-error" role="alert">{historyError}</p> : <div className="management-practice-history-list">{visibleHistoryAttempts.map((attempt) => <article key={attempt.id}><div><strong>{MANAGEMENT_LESSON_OPTIONS.find((lesson) => lesson.key === attempt.shapeKey)?.label ?? attempt.shapeKey}</strong><small>{formatManagementMoment(attempt.createdAt)}</small></div><b>{attempt.score}/{attempt.total}</b></article>)}{visibleHistoryAttempts.length === 0 && <div className="management-empty-state"><strong>Chưa có lượt tự luyện</strong><p>Học sinh chưa hoàn thành đề nào trong phạm vi đang chọn.</p></div>}</div>}<footer><button type="button" className="is-secondary" onClick={() => setHistoryTarget(null)}>Đóng</button></footer></section></Dialog></Modal></ModalOverlay>}
  </section>
}
