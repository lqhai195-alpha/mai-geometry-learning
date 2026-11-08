'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  MANAGEMENT_LESSON_OPTIONS,
  compareVietnamese,
  formatAttemptScore,
  formatManagementMoment,
  type TopicAnalyticsRow,
} from './managementWorkspaceModels'

function SearchIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg> }
function DetailsIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V9M12 19V5M19 19v-7M3 19h18" /></svg> }

function latestActivityAt(progressAt: number | undefined, practiceAt: number | null) {
  if (progressAt === undefined) return practiceAt
  return practiceAt === null ? progressAt : Math.max(progressAt, practiceAt)
}

export function ClassroomLearningProgress({ classroomId, gradeLevel, historical = false, onViewStudent }: {
  classroomId: string
  gradeLevel: number
  historical?: boolean
  onViewStudent?: (studentId: string) => void
}) {
  const lessons = useMemo(() => MANAGEMENT_LESSON_OPTIONS.filter((lesson) => lesson.grade === gradeLevel), [gradeLevel])
  const [selectedLessonKey, setSelectedLessonKey] = useState(lessons[0]?.key ?? 'cube')
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState<TopicAnalyticsRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (lessons.some((lesson) => lesson.key === selectedLessonKey)) return
    if (lessons[0]) setSelectedLessonKey(lessons[0].key)
  }, [lessons, selectedLessonKey])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    const params = new URLSearchParams({ view: 'topic', classroomId, lessonKey: selectedLessonKey })
    void fetch(`/api/management/student-learning-analytics?${params}`, { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(data.error ?? 'Chưa tải được tiến độ học tập của lớp.')
        if (!cancelled) setRows(data.analytics?.rows ?? [])
      })
      .catch((reason) => { if (!cancelled) { setRows([]); setError(reason instanceof Error ? reason.message : 'Chưa tải được tiến độ học tập của lớp.') } })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [classroomId, retry, selectedLessonKey])

  const filteredRows = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('vi-VN')
    return rows.filter((row) => !normalizedQuery || `${row.name} ${row.username}`.toLocaleLowerCase('vi-VN').includes(normalizedQuery))
      .sort((left, right) => (left.progress?.percent ?? 0) - (right.progress?.percent ?? 0) || compareVietnamese(left.name, right.name))
  }, [query, rows])
  const completedCount = rows.filter((row) => row.progress?.status === 'completed' || (row.progress?.percent ?? 0) >= 100).length
  const startedCount = rows.filter((row) => row.progress || row.practice.attemptCount > 0).length
  const scores = rows.flatMap((row) => row.practice.latestScore10 === null ? [] : [row.practice.latestScore10])
  const averageScore = scores.length === 0 ? null : Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length * 10) / 10
  const supportCount = rows.filter((row) => (row.progress?.percent ?? 0) < 50 || (row.practice.latestScore10 !== null && row.practice.latestScore10 < 5)).length

  return <section className="management-classroom-learning">
    <header className="management-classroom-learning-heading"><div><span>{historical ? 'Lịch sử theo chủ đề' : 'Tiến độ theo chủ đề'}</span><h2>{lessons.find((lesson) => lesson.key === selectedLessonKey)?.label ?? 'Hình khối'}</h2><p>{historical ? 'Chỉ hiển thị bài làm được ghi nhận cho lớp này và tiến độ bài học đã giao trong lớp. Tài khoản đã xóa vĩnh viễn không còn trong danh sách cá nhân.' : 'Theo dõi mức hoàn thành và kết quả luyện tập trong chính chuỗi bài học.'}</p></div><label><span>Hình khối</span><select value={selectedLessonKey} onChange={(event) => setSelectedLessonKey(event.target.value as typeof selectedLessonKey)}>{lessons.map((lesson) => <option key={lesson.key} value={lesson.key}>{lesson.label}</option>)}</select></label></header>
    <section className="management-workspace-metrics is-classroom-progress" aria-label="Tổng quan tiến độ lớp"><div><span>Đã bắt đầu</span><strong>{startedCount}/{rows.length}</strong><small>học sinh có hoạt động</small></div><div><span>Đã hoàn thành</span><strong>{completedCount}</strong><small>hoàn tất toàn bộ bài học</small></div><div><span>Điểm luyện trong bài</span><strong>{averageScore === null ? '—' : `${averageScore}/10`}</strong><small>kết quả gần nhất</small></div><div><span>Cần hỗ trợ</span><strong>{supportCount}</strong><small>tiến độ thấp hoặc điểm dưới 5</small></div></section>
    <label className="management-classroom-learning-search"><span>Tìm học sinh</span><div><SearchIcon /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tên hoặc tên đăng nhập" /></div></label>
    {error && <p className="management-inline-error" role="alert">{error}<button type="button" onClick={() => setRetry((value) => value + 1)}>Thử lại</button></p>}
    {loading ? <div className="management-list-skeleton"><i /><i /><i /></div> : !error && filteredRows.length === 0 ? <div className="management-empty-state"><strong>Chưa có học sinh phù hợp</strong><p>Thử xóa từ khóa hoặc chọn hình khối khác.</p></div> : <div className="management-learning-analytics-table is-topic"><header><span>Học sinh</span><span>Tiến độ bài học</span><span>Luyện trong bài</span><span>Số lần luyện</span><span>Hoạt động gần nhất</span><span>Hồ sơ</span></header>{filteredRows.map((row) => <article key={row.studentId}><div data-label="Học sinh"><strong>{row.name}</strong><small>@{row.username}</small></div><div data-label="Tiến độ bài học" className="management-topic-progress"><strong>{row.progress?.percent ?? 0}%</strong><progress value={row.progress?.percent ?? 0} max={100} /><small>{row.progress?.status === 'completed' ? 'Đã hoàn thành' : row.progress ? 'Đang học' : 'Chưa bắt đầu'}</small></div><div data-label="Luyện trong bài"><strong className="is-score">{formatAttemptScore(row.practice)}</strong><small>{row.practice.bestScore10 === null ? 'Chưa có kết quả' : `Cao nhất ${row.practice.bestScore10}/10`}</small></div><div data-label="Số lần luyện"><strong>{row.practice.attemptCount}</strong></div><div data-label="Hoạt động gần nhất"><span>{formatManagementMoment(latestActivityAt(row.progress?.lastActivityAt, row.practice.latestAt))}</span></div><div className="management-student-actions" data-label="Hồ sơ">{onViewStudent && <button type="button" className="management-student-icon-action" aria-label={`Mở hồ sơ học tập của ${row.name}`} data-tooltip="Mở hồ sơ học tập" onClick={() => onViewStudent(row.studentId)}><DetailsIcon /></button>}</div></article>)}</div>}
  </section>
}
