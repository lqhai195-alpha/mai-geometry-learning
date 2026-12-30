'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  compareVietnamese,
  MANAGEMENT_LESSON_OPTIONS,
  type ManagedClassroomOption,
  type ManagedStudentRow,
} from './managementWorkspaceModels'

type PracticalActivityKey = 'basic_build' | 'creative_build'
type PracticalStatus = 'uploading' | 'submitted' | 'redo_requested'

type SubmissionRow = {
  id: string
  studentId: string
  studentName: string
  activityTitle: string
  lessonKey: string
  activityKey: PracticalActivityKey
  status: PracticalStatus
  latestAttemptId: string | null
  latestAttemptNumber: number
  updatedAt: number
  teacherViewedAt: number | null
  commentCount: number
  teacherCommentCount: number
}

type SubmissionDetail = {
  submission: { id: string; status: PracticalStatus; latestAttemptId: string | null; latestAttemptNumber: number }
  studentName: string
  activityTitle: string
  lessonKey: string
  activityKey: PracticalActivityKey
  attempts: Array<{ id: string; attemptNumber: number; status: string; submittedAt: number | null; studentNote: string | null }>
  assets: Array<{ id: string; attemptId: string; kind: 'image' | 'video'; fileName: string; url: string }>
  comments: Array<{ id: string; attemptId: string; authorName: string; authorRole: string; kind: string; body: string; createdAt: number; media: { kind: 'image' | 'video'; url: string; fileName: string } | null }>
}

const LESSON_LABELS = new Map(MANAGEMENT_LESSON_OPTIONS.map((lesson) => [lesson.key, lesson.label]))

function lessonLabel(lessonKey: string) {
  return LESSON_LABELS.get(lessonKey as never) ?? 'Chủ đề hình khối'
}

function activityLabel(activityKey: PracticalActivityKey) {
  return activityKey === 'basic_build' ? 'Thực hành cơ bản' : 'Sản phẩm sáng tạo'
}

function statusLabel(status: string) {
  if (status === 'redo_requested') return 'Cần học sinh làm lại'
  if (status === 'uploading') return 'Đang tải lên'
  return 'Đã nộp'
}

function formatMoment(timestamp: number | null) {
  if (!timestamp) return 'Chưa có thời gian'
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(timestamp * 1000))
}

export function PracticalSubmissionManagement({
  role,
  students,
  classrooms,
  scope = 'all',
  initialStudentId,
  initialSubmissionId,
}: {
  role: 'admin' | 'teacher'
  students: ManagedStudentRow[]
  classrooms: ManagedClassroomOption[]
  scope?: 'all' | PracticalActivityKey
  initialStudentId?: string
  initialSubmissionId?: string
}) {
  const [rows, setRows] = useState<SubmissionRow[]>([])
  const [activity, setActivity] = useState<'all' | PracticalActivityKey>('all')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<'all' | PracticalStatus>('all')
  const [feedback, setFeedback] = useState<'all' | 'pending'>('all')
  const [lessonKey, setLessonKey] = useState('all')
  const [classroomId, setClassroomId] = useState('all')
  const [studentId, setStudentId] = useState(initialStudentId ?? 'all')
  const [teacherId, setTeacherId] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [detail, setDetail] = useState<SubmissionDetail | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [comment, setComment] = useState('')
  const [redoReason, setRedoReason] = useState('')
  const [busy, setBusy] = useState(false)
  const openedInitial = useRef(false)

  const studentById = useMemo(() => new Map(students.map((student) => [student.id, student])), [students])
  const scopedRows = useMemo(() => scope === 'all' ? rows : rows.filter((row) => row.activityKey === scope), [rows, scope])

  const loadRows = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/management/practical-submissions', { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tải được sản phẩm thực hành.')
      setRows(data.submissions ?? [])
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa tải được sản phẩm thực hành.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadRows() }, [loadRows])
  useEffect(() => {
    if (openedInitial.current || !initialSubmissionId || !scopedRows.some((row) => row.id === initialSubmissionId)) return
    openedInitial.current = true
    void openDetail(initialSubmissionId)
  // Open only after the scoped list has confirmed this submission is visible.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSubmissionId, scopedRows])

  const teacherOptions = useMemo(() => {
    const available = new Map<string, string>()
    for (const row of scopedRows) {
      const student = studentById.get(row.studentId)
      if (student?.teacherId && student.teacherName) available.set(student.teacherId, student.teacherName)
    }
    return [...available].sort((left, right) => compareVietnamese(left[1], right[1]))
  }, [scopedRows, studentById])

  const classroomOptions = useMemo(() => {
    const availableIds = new Set(scopedRows.map((row) => studentById.get(row.studentId)?.classroom?.id).filter(Boolean))
    return classrooms
      .filter((classroom) => availableIds.has(classroom.id))
      .sort((left, right) => (left.gradeLevel ?? 99) - (right.gradeLevel ?? 99) || compareVietnamese(left.name, right.name))
  }, [classrooms, scopedRows, studentById])
  const studentOptions = useMemo(() => [...new Map(scopedRows.map((row) => [row.studentId, row.studentName])).entries()]
    .sort((left, right) => compareVietnamese(left[1], right[1])), [scopedRows])

  const activityCounts = useMemo(() => ({
    all: rows.length,
    basic_build: rows.filter((row) => row.activityKey === 'basic_build').length,
    creative_build: rows.filter((row) => row.activityKey === 'creative_build').length,
  }), [rows])

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('vi-VN')
    return scopedRows.filter((row) => {
      const student = studentById.get(row.studentId)
      if (activity !== 'all' && row.activityKey !== activity) return false
      if (status !== 'all' && row.status !== status) return false
      if (feedback === 'pending' && (row.status !== 'submitted' || row.teacherCommentCount > 0)) return false
      if (lessonKey !== 'all' && row.lessonKey !== lessonKey) return false
      if (studentId !== 'all' && row.studentId !== studentId) return false
      if (classroomId !== 'all' && student?.classroom?.id !== classroomId) return false
      if (role === 'admin' && teacherId !== 'all' && student?.teacherId !== teacherId) return false
      if (!normalized) return true
      return [row.studentName, row.activityTitle, lessonLabel(row.lessonKey), student?.classroom?.name, student?.teacherName]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase('vi-VN')
        .includes(normalized)
    })
  }, [activity, classroomId, feedback, lessonKey, query, role, scopedRows, status, studentById, studentId, teacherId])

  const selectedRow = detailId ? rows.find((row) => row.id === detailId) ?? null : null
  const selectedStudent = selectedRow ? studentById.get(selectedRow.studentId) ?? null : null
  const newSubmissionCount = scopedRows.filter((row) => row.status === 'submitted' && !row.teacherViewedAt).length
  const redoCount = scopedRows.filter((row) => row.status === 'redo_requested').length
  const hasFilters = Boolean(query.trim()) || scope === 'all' && activity !== 'all' || status !== 'all' || feedback !== 'all' || lessonKey !== 'all' || classroomId !== 'all' || studentId !== 'all' || teacherId !== 'all'

  function clearFilters() {
    setQuery('')
    setActivity('all')
    setStatus('all')
    setFeedback('all')
    setLessonKey('all')
    setClassroomId('all')
    setStudentId('all')
    setTeacherId('all')
  }

  async function openDetail(id: string) {
    setDetailId(id)
    setDetail(null)
    setComment('')
    setRedoReason('')
    try {
      const response = await fetch(`/api/management/practical-submissions/${id}`, { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tải được chi tiết sản phẩm.')
      setDetail(data)
      if (role === 'teacher') {
        setRows((current) => current.map((row) => row.id === id ? { ...row, teacherViewedAt: Math.floor(Date.now() / 1000) } : row))
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa tải được chi tiết sản phẩm.')
      setDetailId(null)
    }
  }

  async function sendComment() {
    if (!detail?.submission.latestAttemptId || !comment.trim()) return
    setBusy(true)
    try {
      const response = await fetch(`/api/practical/submissions/${detail.submission.id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attemptId: detail.submission.latestAttemptId, body: comment }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa gửi được nhận xét.')
      setComment('')
      await openDetail(detail.submission.id)
      await loadRows()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa gửi được nhận xét.')
    } finally {
      setBusy(false)
    }
  }

  async function requestRedo() {
    if (!detail?.submission.latestAttemptId || redoReason.trim().length < 3) return
    setBusy(true)
    try {
      const response = await fetch(`/api/management/practical-submissions/${detail.submission.id}/request-redo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expectedAttemptId: detail.submission.latestAttemptId, reason: redoReason }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa gửi được yêu cầu làm lại.')
      setRedoReason('')
      await openDetail(detail.submission.id)
      await loadRows()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa gửi được yêu cầu làm lại.')
    } finally {
      setBusy(false)
    }
  }

  return <section className="management-practical-workspace">
    <header>
      <div><span>Theo dõi sản phẩm</span><h2>{scope === 'all' ? 'Sản phẩm theo nhóm học sinh' : activityLabel(scope)}</h2><p>Xem ảnh hoặc video, trao đổi trực tiếp và yêu cầu làm lại khi sản phẩm chưa đạt.</p></div>
      <div className="management-practical-summary" aria-label="Tổng hợp sản phẩm thực hành">
        <span><b>{scopedRows.length}</b><small>Tổng sản phẩm</small></span>
        <span><b>{newSubmissionCount}</b><small>{role === 'admin' ? 'Chưa giáo viên xem' : 'Mới nộp'}</small></span>
        <span><b>{redoCount}</b><small>Đang chờ làm lại</small></span>
      </div>
    </header>

    {scope === 'all' && <nav className="management-practical-tabs" aria-label="Loại sản phẩm thực hành">
      <button type="button" className={activity === 'all' ? 'is-active' : ''} onClick={() => setActivity('all')}>Tất cả <span>{activityCounts.all}</span></button>
      <button type="button" className={activity === 'basic_build' ? 'is-active' : ''} onClick={() => setActivity('basic_build')}>Thực hành cơ bản <span>{activityCounts.basic_build}</span></button>
      <button type="button" className={activity === 'creative_build' ? 'is-active' : ''} onClick={() => setActivity('creative_build')}>Sản phẩm sáng tạo <span>{activityCounts.creative_build}</span></button>
    </nav>}

    <div className={`management-practical-toolbar ${role === 'admin' ? 'is-admin' : ''}`}>
      <label className="is-search"><span>Tìm sản phẩm</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tên học sinh, lớp hoặc hoạt động" /></label>
      <label><span>Hình khối</span><select value={lessonKey} onChange={(event) => setLessonKey(event.target.value)}><option value="all">Tất cả hình khối</option>{MANAGEMENT_LESSON_OPTIONS.map((lesson) => <option key={lesson.key} value={lesson.key}>{lesson.label}</option>)}</select></label>
      <label><span>Lớp</span><select value={classroomId} onChange={(event) => setClassroomId(event.target.value)}><option value="all">Tất cả lớp</option>{classroomOptions.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name}</option>)}</select></label>
      <label><span>Học sinh</span><select value={studentId} onChange={(event) => setStudentId(event.target.value)}><option value="all">Tất cả học sinh</option>{studentOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
      {role === 'admin' && <label><span>Giáo viên</span><select value={teacherId} onChange={(event) => setTeacherId(event.target.value)}><option value="all">Tất cả giáo viên</option>{teacherOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>}
      <label><span>Trạng thái</span><select value={status} onChange={(event) => setStatus(event.target.value as typeof status)}><option value="all">Tất cả trạng thái</option><option value="submitted">Đã nộp</option><option value="redo_requested">Chờ làm lại</option><option value="uploading">Đang tải lên</option></select></label>
      <label><span>Phản hồi</span><select value={feedback} onChange={(event) => setFeedback(event.target.value as typeof feedback)}><option value="all">Tất cả</option><option value="pending">Chưa có phản hồi giáo viên</option></select></label>
      <footer><p><strong>{filtered.length}</strong> sản phẩm phù hợp</p>{hasFilters && <button type="button" onClick={clearFilters}>Đặt lại bộ lọc</button>}</footer>
    </div>

    {error && <div className="management-practical-error"><span>{error}</span><button type="button" onClick={() => void loadRows()}>Thử lại</button></div>}

    {loading
      ? <div className="management-empty-state"><strong>Đang tải sản phẩm...</strong></div>
      : filtered.length === 0
        ? <div className="management-empty-state"><strong>{scopedRows.length === 0 ? 'Chưa có sản phẩm được nộp' : 'Không có sản phẩm phù hợp'}</strong><p>{scopedRows.length === 0 ? 'Khi học sinh nộp bài, sản phẩm sẽ xuất hiện tại đây.' : 'Thử đổi bộ lọc.'}</p></div>
        : <div className="management-practical-table">
          <header><span>Học sinh</span><span>Chủ đề và hoạt động</span><span>Phản hồi</span><span>Lần nộp</span><span>Trạng thái</span><span>Cập nhật</span><span /></header>
          {filtered.map((row) => {
            const student = studentById.get(row.studentId)
            const isNew = row.status === 'submitted' && !row.teacherViewedAt
            return <article key={row.id} className={isNew ? 'is-new' : ''}>
              <div data-label="Học sinh"><strong>{row.studentName}</strong><small>{student?.classroom?.name ?? 'Chưa xếp lớp'}{role === 'admin' && student?.teacherName ? ` · ${student.teacherName}` : ''}</small>{isNew && <em>{role === 'admin' ? 'Giáo viên chưa xem' : 'Mới nộp'}</em>}</div>
              <div data-label="Chủ đề và hoạt động"><strong>{lessonLabel(row.lessonKey)}</strong><small>{row.activityTitle}</small></div>
              <div data-label="Phản hồi"><strong>{row.commentCount} bình luận · lần mới nhất</strong><small>{row.teacherCommentCount ? 'Đã có phản hồi giáo viên' : 'Chưa có phản hồi giáo viên'}</small></div>
              <div data-label="Lần nộp"><strong>Lần {row.latestAttemptNumber}</strong></div>
              <div data-label="Trạng thái"><span className={`is-${row.status}`}>{statusLabel(row.status)}</span></div>
              <div data-label="Cập nhật"><strong>{formatMoment(row.updatedAt)}</strong></div>
              <button type="button" onClick={() => void openDetail(row.id)}>Mở bài</button>
            </article>
          })}
        </div>}

    {detailId && <div className="management-practical-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setDetailId(null) }}>
      <section role="dialog" aria-modal="true" aria-label="Chi tiết sản phẩm thực hành" className="management-practical-detail">
        <header><div><span>{detail ? activityLabel(detail.activityKey) : 'Sản phẩm thực hành'}</span><h2>{detail?.studentName ?? 'Đang tải...'}</h2><p>{detail ? `${lessonLabel(detail.lessonKey)} · ${detail.activityTitle}` : 'Đang chuẩn bị nội dung'}</p></div><button type="button" onClick={() => setDetailId(null)} aria-label="Đóng">×</button></header>
        {!detail
          ? <div className="management-empty-state"><strong>Đang tải bài...</strong></div>
          : <div className="management-practical-detail-body">
            <div className="management-practical-detail-meta"><span><small>Lớp</small><b>{selectedStudent?.classroom?.name ?? 'Chưa xếp lớp'}</b></span>{role === 'admin' && <span><small>Giáo viên phụ trách</small><b>{selectedStudent?.teacherName ?? 'Chưa xác định'}</b></span>}<span><small>Trạng thái</small><b>{statusLabel(detail.submission.status)}</b></span><span><small>Lần gần nhất</small><b>Lần {detail.submission.latestAttemptNumber}</b></span></div>
            {detail.attempts.map((attempt) => {
              const attemptAssets = detail.assets.filter((asset) => asset.attemptId === attempt.id)
              const attemptComments = detail.comments.filter((item) => item.attemptId === attempt.id)
              return <article key={attempt.id}>
                <header><div><b>Lần {attempt.attemptNumber}</b><span>{formatMoment(attempt.submittedAt)}</span></div><small>{statusLabel(attempt.status)}</small></header>
                {attempt.studentNote && <p><b>Ghi chú của học sinh:</b> {attempt.studentNote}</p>}
                {attemptAssets.length > 0 ? <div className="management-practical-media">{attemptAssets.map((asset) => asset.kind === 'video' ? <video key={asset.id} src={asset.url} controls preload="metadata" /> : <img key={asset.id} src={asset.url} alt={asset.fileName} />)}</div> : <div className="management-practical-no-media">Không còn tệp media của lần nộp này.</div>}
                {attemptComments.length > 0 && <div className="management-practical-comments">{attemptComments.map((item) => <p key={item.id} className={item.kind === 'redo_reason' ? 'is-redo' : ''}><b>{item.authorName}{item.authorRole === 'teacher' ? ' · Giáo viên' : ''}</b><span>{item.body}{item.media?.kind === 'image' && <img src={item.media.url} alt={item.media.fileName} />}{item.media?.kind === 'video' && <video src={item.media.url} controls preload="metadata" aria-label={item.media.fileName} />}<small>{formatMoment(item.createdAt)}</small></span></p>)}</div>}
              </article>
            })}
            <section className="management-practical-response">
              <label><span>Nhận xét cho học sinh</span><textarea rows={3} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Ghi lời động viên hoặc góp ý cụ thể..." /></label>
              <button type="button" disabled={busy || !comment.trim()} onClick={() => void sendComment()}>{busy ? 'Đang gửi...' : 'Gửi nhận xét'}</button>
              {detail.submission.status === 'submitted' && <div><label><span>Yêu cầu làm lại <small>— cần nêu rõ điểm học sinh phải sửa</small></span><textarea rows={3} value={redoReason} onChange={(event) => setRedoReason(event.target.value)} placeholder="Ví dụ: Em dán lại mặt bên và chụp rõ ba kích thước nhé." /></label><button type="button" className="is-redo" disabled={busy || redoReason.trim().length < 3} onClick={() => void requestRedo()}>Yêu cầu làm lại</button></div>}
            </section>
          </div>}
      </section>
    </div>}
  </section>
}
