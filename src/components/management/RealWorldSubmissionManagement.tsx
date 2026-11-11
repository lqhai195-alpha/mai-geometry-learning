'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { compareVietnamese, MANAGEMENT_LESSON_OPTIONS, type ManagedClassroomOption, type ManagedStudentRow } from './managementWorkspaceModels'

type SubmissionRow = {
  id: string
  studentId: string
  studentName: string
  problemId: string
  prompt: string
  lessonKey: string
  teacherId: string
  teacherName: string
  submittedAt: number
  updatedAt: number
  commentCount: number
  teacherCommentCount: number
}

type SubmissionDetail = {
  submission: SubmissionRow & {
    imageUrl: string
    imageFileName: string
    answerText: string
    fileUrl: string | null
    fileMimeType: string | null
    fileName: string | null
  }
  comments: Array<{ id: string; authorName: string; authorRole: string; body: string; createdAt: number }>
}

const lessonLabels = new Map(MANAGEMENT_LESSON_OPTIONS.map((lesson) => [lesson.key, lesson.label]))

function lessonLabel(key: string) {
  return lessonLabels.get(key as never) ?? 'Chủ đề hình khối'
}

function formatMoment(timestamp: number) {
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(timestamp * 1000))
}

export function RealWorldSubmissionManagement({ role, students, classrooms, initialStudentId, initialSubmissionId }: {
  role: 'admin' | 'teacher'
  students: ManagedStudentRow[]
  classrooms: ManagedClassroomOption[]
  initialStudentId?: string
  initialSubmissionId?: string
}) {
  const [rows, setRows] = useState<SubmissionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [lessonKey, setLessonKey] = useState('all')
  const [classroomId, setClassroomId] = useState('all')
  const [studentId, setStudentId] = useState(initialStudentId ?? 'all')
  const [teacherId, setTeacherId] = useState('all')
  const [feedback, setFeedback] = useState<'all' | 'pending'>('all')
  const [detailId, setDetailId] = useState<string | null>(null)
  const [detail, setDetail] = useState<SubmissionDetail | null>(null)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const openedInitial = useRef(false)
  const studentById = useMemo(() => new Map(students.map((student) => [student.id, student])), [students])

  const loadRows = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/management/real-world-submissions', { cache: 'no-store' })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(body.error ?? 'Chưa tải được bài làm.')
      setRows(body.submissions ?? [])
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa tải được bài làm.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadRows() }, [loadRows])
  useEffect(() => {
    if (openedInitial.current || !initialSubmissionId || !rows.some((row) => row.id === initialSubmissionId)) return
    openedInitial.current = true
    void openDetail(initialSubmissionId)
  // Open only after the list has confirmed this submission is visible.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSubmissionId, rows])

  const teacherOptions = useMemo(() => [...new Map(rows.map((row) => [row.teacherId, row.teacherName])).entries()]
    .sort((left, right) => compareVietnamese(left[1], right[1])), [rows])
  const classroomOptions = useMemo(() => {
    const ids = new Set(rows.map((row) => studentById.get(row.studentId)?.classroom?.id))
    return classrooms.filter((classroom) => ids.has(classroom.id))
      .sort((left, right) => (left.gradeLevel ?? 99) - (right.gradeLevel ?? 99) || compareVietnamese(left.name, right.name))
  }, [classrooms, rows, studentById])
  const studentOptions = useMemo(() => [...new Map(rows.map((row) => [row.studentId, row.studentName])).entries()]
    .sort((left, right) => compareVietnamese(left[1], right[1])), [rows])
  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('vi-VN')
    return rows.filter((row) => {
      const classroom = studentById.get(row.studentId)?.classroom
      if (lessonKey !== 'all' && row.lessonKey !== lessonKey) return false
      if (classroomId !== 'all' && classroom?.id !== classroomId) return false
      if (studentId !== 'all' && row.studentId !== studentId) return false
      if (role === 'admin' && teacherId !== 'all' && row.teacherId !== teacherId) return false
      if (feedback === 'pending' && row.teacherCommentCount > 0) return false
      if (!normalized) return true
      return [row.studentName, row.prompt, lessonLabel(row.lessonKey), classroom?.name, row.teacherName]
        .filter(Boolean).join(' ').toLocaleLowerCase('vi-VN').includes(normalized)
    })
  }, [rows, query, lessonKey, classroomId, role, teacherId, feedback, studentById, studentId])
  const pendingCount = rows.filter((row) => row.teacherCommentCount === 0).length
  const hasFilters = Boolean(query.trim()) || lessonKey !== 'all' || classroomId !== 'all' || studentId !== 'all' || teacherId !== 'all' || feedback !== 'all'

  async function openDetail(id: string) {
    setDetailId(id)
    setDetail(null)
    setDetailError(null)
    setComment('')
    try {
      const response = await fetch(`/api/management/real-world-submissions/${id}`, { cache: 'no-store' })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(body.error ?? 'Chưa tải được chi tiết bài làm.')
      setDetail(body)
    } catch (reason) {
      setDetailError(reason instanceof Error ? reason.message : 'Chưa tải được chi tiết bài làm.')
    }
  }

  async function sendComment() {
    if (!detail || !comment.trim() || role !== 'teacher') return
    setBusy(true)
    setDetailError(null)
    try {
      const response = await fetch(`/api/real-world-problems/${encodeURIComponent(detail.submission.lessonKey)}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submissionId: detail.submission.id, body: comment }),
      })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(body.error ?? 'Chưa gửi được bình luận.')
      await Promise.all([openDetail(detail.submission.id), loadRows()])
    } catch (reason) {
      setDetailError(reason instanceof Error ? reason.message : 'Chưa gửi được bình luận.')
    } finally {
      setBusy(false)
    }
  }

  function clearFilters() {
    setQuery('')
    setLessonKey('all')
    setClassroomId('all')
    setStudentId('all')
    setTeacherId('all')
    setFeedback('all')
  }

  const selectedStudent = detail ? studentById.get(detail.submission.studentId) : null
  return <section className="management-practical-workspace management-real-world-workspace">
    <header>
      <div><span>Theo dõi bài làm</span><h2>Giải quyết vấn đề thực tiễn</h2><p>Xem lời giải, tệp đính kèm và cuộc trao đổi dưới từng đề bài.</p></div>
      <div className="management-practical-summary" aria-label="Tổng hợp bài làm thực tiễn">
        <span><b>{rows.length}</b><small>Bài đã nộp</small></span>
        <span><b>{pendingCount}</b><small>Chưa có phản hồi giáo viên</small></span>
      </div>
    </header>

    <div className={`management-practical-toolbar ${role === 'admin' ? 'is-admin' : ''}`}>
      <label className="is-search"><span>Tìm bài làm</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Học sinh, lớp hoặc nội dung đề" /></label>
      <label><span>Hình khối</span><select value={lessonKey} onChange={(event) => setLessonKey(event.target.value)}><option value="all">Tất cả hình khối</option>{MANAGEMENT_LESSON_OPTIONS.map((lesson) => <option key={lesson.key} value={lesson.key}>{lesson.label}</option>)}</select></label>
      <label><span>Lớp</span><select value={classroomId} onChange={(event) => setClassroomId(event.target.value)}><option value="all">Tất cả lớp</option>{classroomOptions.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name}</option>)}</select></label>
      <label><span>Học sinh</span><select value={studentId} onChange={(event) => setStudentId(event.target.value)}><option value="all">Tất cả học sinh</option>{studentOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
      {role === 'admin' && <label><span>Giáo viên</span><select value={teacherId} onChange={(event) => setTeacherId(event.target.value)}><option value="all">Tất cả giáo viên</option>{teacherOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>}
      <label><span>Phản hồi</span><select value={feedback} onChange={(event) => setFeedback(event.target.value as typeof feedback)}><option value="all">Tất cả</option><option value="pending">Chưa có phản hồi giáo viên</option></select></label>
      <footer><p><strong>{filtered.length}</strong> bài làm phù hợp</p>{hasFilters && <button type="button" onClick={clearFilters}>Đặt lại bộ lọc</button>}</footer>
    </div>

    {error && <div className="management-practical-error" role="alert"><span>{error}</span><button type="button" onClick={() => void loadRows()}>Thử lại</button></div>}
    {loading ? <div className="management-empty-state"><strong>Đang tải bài làm...</strong></div>
      : filtered.length === 0 ? <div className="management-empty-state"><strong>{rows.length === 0 ? 'Chưa có bài làm được nộp' : 'Không có bài làm phù hợp'}</strong><p>{rows.length === 0 ? 'Bài học sinh nộp ở phần giải quyết vấn đề thực tiễn sẽ xuất hiện tại đây.' : 'Thử đổi bộ lọc.'}</p></div>
        : <div className="management-practical-table">
          <header><span>Học sinh</span><span>Hình khối và đề bài</span><span>Phản hồi</span><span>Giáo viên</span><span>Cập nhật</span><span /></header>
          {filtered.map((row) => <article key={row.id}>
            <div data-label="Học sinh"><strong>{row.studentName}</strong><small>{studentById.get(row.studentId)?.classroom?.name ?? 'Chưa xếp lớp'}</small></div>
            <div data-label="Hình khối và đề bài"><strong>{lessonLabel(row.lessonKey)}</strong><small title={row.prompt}>{row.prompt}</small></div>
            <div data-label="Phản hồi"><strong>{row.commentCount} bình luận</strong><small>{row.teacherCommentCount ? 'Đã có phản hồi giáo viên' : 'Chưa có phản hồi giáo viên'}</small></div>
            <div data-label="Giáo viên"><strong>{row.teacherName}</strong></div>
            <div data-label="Cập nhật"><strong>{formatMoment(row.updatedAt)}</strong></div>
            <button type="button" onClick={() => void openDetail(row.id)}>Mở bài</button>
          </article>)}
        </div>}

    {detailId && <div className="management-practical-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setDetailId(null) }}>
      <section role="dialog" aria-modal="true" aria-label="Chi tiết bài làm thực tiễn" className="management-practical-detail">
        <header><div><span>Giải quyết vấn đề thực tiễn</span><h2>{detail?.submission.studentName ?? 'Đang tải...'}</h2><p>{detail ? lessonLabel(detail.submission.lessonKey) : 'Đang chuẩn bị nội dung'}</p></div><button type="button" onClick={() => setDetailId(null)} aria-label="Đóng">×</button></header>
        <div className="management-practical-detail-body">
          {detailError && <div className="management-practical-error" role="alert"><span>{detailError}</span><button type="button" onClick={() => void openDetail(detailId)}>Thử lại</button></div>}
          {!detail && !detailError && <div className="management-empty-state"><strong>Đang tải bài...</strong></div>}
          {detail && <>
            <div className="management-practical-detail-meta"><span><small>Lớp</small><b>{selectedStudent?.classroom?.name ?? 'Chưa xếp lớp'}</b></span><span><small>Thời điểm nộp</small><b>{formatMoment(detail.submission.submittedAt)}</b></span><span><small>Bình luận</small><b>{detail.comments.length}</b></span></div>
            <article className="management-real-world-problem"><header><div><b>Đề bài</b></div></header><p>{detail.submission.prompt}</p><img src={detail.submission.imageUrl} alt={detail.submission.imageFileName} /></article>
            <article className="management-real-world-answer"><header><div><b>Bài làm của {detail.submission.studentName}</b><span>{formatMoment(detail.submission.updatedAt)}</span></div></header>{detail.submission.answerText && <p>{detail.submission.answerText}</p>}{detail.submission.fileUrl && detail.submission.fileMimeType?.startsWith('image/') && <img src={detail.submission.fileUrl} alt={detail.submission.fileName ?? 'Ảnh bài làm'} />}{detail.submission.fileUrl && detail.submission.fileMimeType === 'video/mp4' && <video src={detail.submission.fileUrl} controls preload="metadata" />}{detail.submission.fileUrl && !['video/mp4'].includes(detail.submission.fileMimeType ?? '') && !detail.submission.fileMimeType?.startsWith('image/') && <a href={detail.submission.fileUrl} target="_blank" rel="noreferrer">Mở tệp bài làm: {detail.submission.fileName ?? 'Tệp đính kèm'}</a>}</article>
            <article><header><div><b>Trao đổi về bài làm</b></div></header>{detail.comments.length === 0 ? <p>Chưa có bình luận.</p> : <div className="management-practical-comments">{detail.comments.map((item) => <p key={item.id}><b>{item.authorName}{item.authorRole === 'teacher' ? ' · Giáo viên' : ''}</b><span>{item.body}<small>{formatMoment(item.createdAt)}</small></span></p>)}</div>}</article>
            {role === 'teacher' && <section className="management-practical-response"><label><span>Bình luận cho học sinh</span><textarea rows={3} maxLength={1200} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Góp ý cụ thể cho bài làm..." /></label><button type="button" disabled={busy || !comment.trim()} onClick={() => void sendComment()}>{busy ? 'Đang gửi...' : 'Gửi bình luận'}</button></section>}
            <a className="management-real-world-lesson-link" href={`/learn/${encodeURIComponent(detail.submission.lessonKey)}?section=real-world-problem`} target="_blank" rel="noreferrer">Mở bài học ↗</a>
          </>}
        </div>
      </section>
    </div>}
  </section>
}
