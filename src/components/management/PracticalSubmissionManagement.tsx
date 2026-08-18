'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

type SubmissionRow = {
  id: string
  studentName: string
  activityTitle: string
  status: 'uploading' | 'submitted' | 'redo_requested'
  latestAttemptId: string | null
  latestAttemptNumber: number
  updatedAt: number
  teacherViewedAt: number | null
}

type SubmissionDetail = {
  submission: { id: string; status: string; latestAttemptId: string | null; latestAttemptNumber: number }
  studentName: string
  activityTitle: string
  attempts: Array<{ id: string; attemptNumber: number; status: string; submittedAt: number | null; studentNote: string | null }>
  assets: Array<{ id: string; attemptId: string; kind: 'image' | 'video'; fileName: string; url: string }>
  comments: Array<{ id: string; attemptId: string; authorName: string; kind: string; body: string }>
}

function statusLabel(status: SubmissionRow['status']) {
  if (status === 'redo_requested') return 'Đã yêu cầu làm lại'
  if (status === 'uploading') return 'Đang tải lên'
  return 'Đã nộp'
}

export function PracticalSubmissionManagement() {
  const [rows, setRows] = useState<SubmissionRow[]>([])
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<'all' | SubmissionRow['status']>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [detail, setDetail] = useState<SubmissionDetail | null>(null)
  const [detailId, setDetailId] = useState<string | null>(null)
  const [comment, setComment] = useState('')
  const [redoReason, setRedoReason] = useState('')
  const [busy, setBusy] = useState(false)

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
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { void loadRows() }, [loadRows])

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('vi-VN')
    return rows.filter((row) => (status === 'all' || row.status === status)
      && (!normalized || `${row.studentName} ${row.activityTitle}`.toLocaleLowerCase('vi-VN').includes(normalized)))
  }, [query, rows, status])

  async function openDetail(id: string) {
    setDetailId(id)
    setDetail(null)
    setComment('')
    try {
      const response = await fetch(`/api/management/practical-submissions/${id}`, { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tải được chi tiết sản phẩm.')
      setDetail(data)
      setRows((current) => current.map((row) => row.id === id ? { ...row, teacherViewedAt: Math.floor(Date.now() / 1000) } : row))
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
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attemptId: detail.submission.latestAttemptId, body: comment }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa gửi được nhận xét.')
      setComment('')
      await openDetail(detail.submission.id)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa gửi được nhận xét.')
    } finally { setBusy(false) }
  }

  async function requestRedo() {
    if (!detail?.submission.latestAttemptId || redoReason.trim().length < 3) return
    setBusy(true)
    try {
      const response = await fetch(`/api/management/practical-submissions/${detail.submission.id}/request-redo`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expectedAttemptId: detail.submission.latestAttemptId, reason: redoReason }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa gửi được yêu cầu làm lại.')
      setRedoReason('')
      await openDetail(detail.submission.id)
      await loadRows()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa gửi được yêu cầu làm lại.')
    } finally { setBusy(false) }
  }

  return <section className="management-practical-workspace">
    <header><div><span>Sản phẩm thực hành</span><h2>Bài học sinh đã nộp</h2><p>Mở bài để xem ảnh, video và trao đổi. Chỉ yêu cầu làm lại khi sản phẩm cần sửa.</p></div><strong>{rows.filter((row) => row.status === 'submitted' && !row.teacherViewedAt).length}<small> sản phẩm mới nộp</small></strong></header>
    <div className="management-practical-toolbar"><label><span>Tìm bài</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tên học sinh hoặc hoạt động" /></label><label><span>Trạng thái</span><select value={status} onChange={(event) => setStatus(event.target.value as typeof status)}><option value="all">Tất cả</option><option value="submitted">Đã nộp</option><option value="redo_requested">Đã yêu cầu làm lại</option><option value="uploading">Đang tải lên</option></select></label><p>{filtered.length} sản phẩm</p></div>
    {error && <div className="management-practical-error"><span>{error}</span><button type="button" onClick={() => void loadRows()}>Thử lại</button></div>}
    {loading ? <div className="management-empty-state"><strong>Đang tải sản phẩm...</strong></div> : filtered.length === 0 ? <div className="management-empty-state"><strong>Chưa có sản phẩm phù hợp</strong><p>Bài học sinh nộp sẽ xuất hiện tại đây.</p></div> : <div className="management-practical-table"><header><span>Học sinh</span><span>Hoạt động</span><span>Lần nộp</span><span>Trạng thái</span><span>Cập nhật</span><span /></header>{filtered.map((row) => <article key={row.id} className={!row.teacherViewedAt && row.status === 'submitted' ? 'is-new' : ''}><div data-label="Học sinh"><strong>{row.studentName}</strong>{!row.teacherViewedAt && row.status === 'submitted' && <small>Mới nộp</small>}</div><div data-label="Hoạt động"><strong>{row.activityTitle}</strong><small>Hình hộp chữ nhật</small></div><div data-label="Lần nộp"><strong>Lần {row.latestAttemptNumber}</strong></div><div data-label="Trạng thái"><span className={`is-${row.status}`}>{statusLabel(row.status)}</span></div><div data-label="Cập nhật"><strong>{new Date(row.updatedAt * 1000).toLocaleDateString('vi-VN')}</strong></div><button type="button" onClick={() => void openDetail(row.id)}>Mở bài</button></article>)}</div>}

    {detailId && <div className="management-practical-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setDetailId(null) }}><section role="dialog" aria-modal="true" aria-label="Chi tiết sản phẩm thực hành" className="management-practical-detail"><header><div><span>Sản phẩm thực hành</span><h2>{detail?.studentName ?? 'Đang tải...'}</h2><p>{detail?.activityTitle}</p></div><button type="button" onClick={() => setDetailId(null)} aria-label="Đóng">×</button></header>{!detail ? <div className="management-empty-state"><strong>Đang tải bài...</strong></div> : <div className="management-practical-detail-body">{detail.attempts.map((attempt) => <article key={attempt.id}><header><div><b>Lần {attempt.attemptNumber}</b><span>{attempt.submittedAt ? new Date(attempt.submittedAt * 1000).toLocaleString('vi-VN') : 'Đang tải lên'}</span></div><small>{attempt.status === 'redo_requested' ? 'Cần làm lại' : 'Đã nộp'}</small></header>{attempt.studentNote && <p>{attempt.studentNote}</p>}<div className="management-practical-media">{detail.assets.filter((asset) => asset.attemptId === attempt.id).map((asset) => asset.kind === 'video' ? <video key={asset.id} src={asset.url} controls preload="metadata" /> : <img key={asset.id} src={asset.url} alt={asset.fileName} />)}</div><div className="management-practical-comments">{detail.comments.filter((item) => item.attemptId === attempt.id).map((item) => <p key={item.id} className={item.kind === 'redo_reason' ? 'is-redo' : ''}><b>{item.authorName}</b><span>{item.body}</span></p>)}</div></article>)}<section className="management-practical-response"><label><span>Nhận xét cho học sinh</span><textarea rows={3} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Ghi lời động viên hoặc góp ý..." /></label><button type="button" disabled={busy || !comment.trim()} onClick={() => void sendComment()}>Gửi nhận xét</button>{detail.submission.status === 'submitted' && <div><label><span>Yêu cầu làm lại <small>— bắt buộc ghi lý do rõ ràng</small></span><textarea rows={3} value={redoReason} onChange={(event) => setRedoReason(event.target.value)} placeholder="Ví dụ: Em dán lại mặt bên và chụp rõ ba kích thước nhé." /></label><button type="button" className="is-redo" disabled={busy || redoReason.trim().length < 3} onClick={() => void requestRedo()}>Yêu cầu làm lại</button></div>}</section></div>}</section></div>}
  </section>
}
