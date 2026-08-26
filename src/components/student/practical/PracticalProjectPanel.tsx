'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CubeLessonSectionId } from '@/modules/curriculum/domain/cubeLessonJourney'
import type { PracticalActivity } from '@/modules/practical-project/domain/activityRegistry'
import { PracticalDomainError, validatePracticalAssets } from '@/modules/practical-project/domain/practicalProject'

type ActivityState = PracticalActivity & {
  submission: null | { id: string; status: 'uploading' | 'submitted' | 'redo_requested'; latestAttemptId: string | null; latestAttemptNumber: number }
}

type SubmissionDetail = {
  submission: { id: string; status: string; latestAttemptId: string | null; latestAttemptNumber: number }
  attempts: Array<{ id: string; attemptNumber: number; submittedAt: number | null; status: string; studentNote: string | null }>
  assets: Array<{ id: string; attemptId: string; kind: 'image' | 'video'; fileName: string; url: string }>
  comments: Array<{ id: string; attemptId: string; authorName: string; authorRole: string; kind: string; body: string; createdAt: number }>
}

function activityKeyForSection(sectionId: CubeLessonSectionId) {
  return sectionId === 'real-product'
    || sectionId === 'student-products'
    || sectionId === 'student-showcase'
    || sectionId === 'creative-build'
    ? 'creative_build'
    : 'basic_build'
}

async function videoDuration(file: File): Promise<number | null> {
  if (file.type !== 'video/mp4') return null
  return new Promise((resolve) => {
    const video = document.createElement('video')
    const url = URL.createObjectURL(file)
    video.preload = 'metadata'
    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) ? Math.round(video.duration * 10) / 10 : null
      URL.revokeObjectURL(url)
      resolve(duration)
    }
    video.onerror = () => { URL.revokeObjectURL(url); resolve(null) }
    video.src = url
  })
}

function statusLabel(status: string) {
  if (status === 'submitted') return 'Đã nộp'
  if (status === 'redo_requested') return 'Cần làm lại'
  if (status === 'uploading') return 'Đang tải lên'
  return 'Chưa nộp'
}

export function PracticalProjectPanel({
  lessonKey,
  sectionId,
  assignmentId,
  viewerMode,
}: {
  lessonKey: string
  sectionId: CubeLessonSectionId
  assignmentId?: string | null
  viewerMode: boolean
}) {
  const [activities, setActivities] = useState<ActivityState[]>([])
  const [apiViewerMode, setApiViewerMode] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null)
  const [files, setFiles] = useState<File[]>([])
  const [checklist, setChecklist] = useState<Record<string, boolean>>({})
  const [studentNote, setStudentNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [detail, setDetail] = useState<SubmissionDetail | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [comment, setComment] = useState('')
  const [zoomedDiagram, setZoomedDiagram] = useState<{ src: string; alt: string } | null>(null)

  const loadActivities = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const query = assignmentId ? `?assignmentId=${encodeURIComponent(assignmentId)}` : ''
      const response = await fetch(`/api/practical/lessons/${lessonKey}${query}`, { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tải được hoạt động thực hành.')
      setApiViewerMode(Boolean(data.viewerMode))
      setActivities(data.activities ?? [])
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Chưa tải được hoạt động thực hành.')
    } finally {
      setLoading(false)
    }
  }, [assignmentId, lessonKey])

  useEffect(() => { void loadActivities() }, [loadActivities])

  const activity = useMemo(() => activities.find((item) => item.activityKey === activityKeyForSection(sectionId)) ?? null, [activities, sectionId])

  useEffect(() => {
    if (!activity) return
    setSelectedStepId(activity.steps[0]?.id ?? null)
    setChecklist(Object.fromEntries(activity.checklist.map((item) => [item.id, false])))
    setFiles([])
    setStudentNote('')
    setDetail(null)
    setDetailOpen(false)
    setZoomedDiagram(null)
  }, [activity?.versionId])

  useEffect(() => {
    if (!zoomedDiagram) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setZoomedDiagram(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [zoomedDiagram])

  async function chooseFiles(fileList: FileList | null) {
    const next = Array.from(fileList ?? [])
    const inputs = await Promise.all(next.map(async (file) => ({
      name: file.name,
      mimeType: file.type,
      byteSize: file.size,
      durationSeconds: await videoDuration(file),
    })))
    try {
      validatePracticalAssets(inputs)
      setFiles(next)
      setMessage(null)
    } catch (error) {
      setFiles([])
      setMessage(error instanceof PracticalDomainError ? error.message : 'Tệp đã chọn chưa hợp lệ.')
    }
  }

  async function submitProject() {
    if (!activity || readOnlyViewer) return
    if (!activity.checklist.every((item) => checklist[item.id])) {
      setMessage('Em hãy kiểm tra đủ các mục trước khi nộp.')
      return
    }
    setBusy(true)
    setMessage('Đang chuẩn bị lần nộp...')
    try {
      const assets = await Promise.all(files.map(async (file) => ({
        name: file.name,
        mimeType: file.type,
        byteSize: file.size,
        durationSeconds: await videoDuration(file),
      })))
      validatePracticalAssets(assets)
      const endpoint = activity.submission?.status === 'redo_requested'
        ? `/api/practical/submissions/${activity.submission.id}/attempts`
        : '/api/practical/submissions'
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activityVersionId: activity.versionId,
          assignmentId: assignmentId ?? null,
          checklist,
          studentNote: studentNote.trim() || null,
          assets,
        }),
      })
      const prepared = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(prepared.error ?? 'Chưa tạo được lần nộp.')
      for (let index = 0; index < prepared.uploadIntents.length; index += 1) {
        const intent = prepared.uploadIntents[index]
        const file = files[index]
        if (!file) throw new Error('Danh sách tệp tải lên đã thay đổi.')
        setMessage(`Đang tải tệp ${index + 1}/${files.length}...`)
        const uploaded = await fetch(intent.url, { method: intent.method, headers: intent.headers, body: file })
        if (!uploaded.ok) throw new Error(`Chưa tải được tệp ${file.name}. Bài cũ vẫn được giữ nguyên.`)
      }
      setMessage('Đang kiểm tra và hoàn tất bài nộp...')
      const finalized = await fetch(`/api/practical/submission-attempts/${prepared.attemptId}/finalize`, { method: 'POST' })
      const finalizedData = await finalized.json().catch(() => ({}))
      if (!finalized.ok) throw new Error(finalizedData.error ?? 'Chưa hoàn tất được lần nộp.')
      setMessage('Đã nộp sản phẩm. Giáo viên có thể xem bài của em.')
      setFiles([])
      await loadActivities()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Chưa nộp được sản phẩm. Bài cũ vẫn được giữ nguyên.')
    } finally {
      setBusy(false)
    }
  }

  async function openSubmission() {
    if (!activity?.submission) return
    setDetailOpen(true)
    try {
      const response = await fetch(`/api/practical/submissions/${activity.submission.id}`, { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tải được bài đã nộp.')
      setDetail(data)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Chưa tải được bài đã nộp.')
    }
  }

  async function sendComment() {
    if (!activity?.submission?.latestAttemptId || !comment.trim()) return
    setBusy(true)
    try {
      const response = await fetch(`/api/practical/submissions/${activity.submission.id}/comments`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attemptId: activity.submission.latestAttemptId, body: comment }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa gửi được nhận xét.')
      setComment('')
      await openSubmission()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Chưa gửi được nhận xét.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <div className="practical-loading"><span /><p>Đang chuẩn bị xưởng thực hành...</p></div>
  if (loadError || !activity) return <div className="practical-empty"><strong>Chưa mở được hoạt động</strong><p>{loadError ?? 'Nội dung thực hành đang được chuẩn bị.'}</p><button type="button" onClick={() => void loadActivities()}>Thử lại</button></div>

  const selectedStep = activity.steps.find((step) => step.id === selectedStepId) ?? activity.steps[0]
  const submissionWorkspace = sectionId === 'student-products' || sectionId === 'student-showcase'
  const readOnlyViewer = viewerMode || apiViewerMode || !submissionWorkspace
  const isProductActivity = activity.kind === 'creative_build'
  const canSubmit = files.length > 0 && activity.checklist.every((item) => checklist[item.id])
  const canUpload = submissionWorkspace && !readOnlyViewer && (!activity.submission || activity.submission.status === 'redo_requested')
  const latestRedoComment = detail?.comments.filter((item) => item.kind === 'redo_reason').at(-1)
  const guideHref = `/learn/${encodeURIComponent(lessonKey)}?${new URLSearchParams({
    section: 'real-product',
    ...(assignmentId ? { assignment: assignmentId } : {}),
  }).toString()}`

  return (
    <div className="practical-project">
      <header className="practical-project-intro">
        <div><span>{activity.eyebrow}</span><h3>{activity.title}</h3></div>
      </header>

      {!submissionWorkspace && <section className="practical-material-strip" aria-label="Vật liệu cần chuẩn bị">
        <strong>Chuẩn bị</strong>
        <p>{activity.materials.join(' · ')}</p>
      </section>}

      {!submissionWorkspace && <div className="practical-step-layout">
        <nav aria-label="Các bước hướng dẫn thực hành">
          {activity.steps.map((step, index) => (
            <button key={step.id} type="button" className={selectedStep?.id === step.id ? 'is-active' : ''} onClick={() => setSelectedStepId(step.id)}>
              <span>{index + 1}</span><b>{step.title}</b>
            </button>
          ))}
        </nav>
        {selectedStep && <article className="practical-step-card">
          <div><small>Bước {activity.steps.findIndex((step) => step.id === selectedStep.id) + 1}</small><h4>{selectedStep.title}</h4><p>{selectedStep.instruction}</p>{selectedStep.tip && <aside><b>Mẹo nhỏ</b>{selectedStep.tip}</aside>}</div>
          {selectedStep.diagram && <button
            type="button"
            className="practical-step-image-button"
            onClick={() => setZoomedDiagram({ src: selectedStep.diagram!, alt: `Minh họa ${selectedStep.title.toLowerCase()}` })}
            aria-label={`Phóng to minh họa ${selectedStep.title.toLowerCase()}`}
          >
            <img src={selectedStep.diagram} alt={`Minh họa ${selectedStep.title.toLowerCase()}`} decoding="async" />
            <span>Chạm để xem lớn</span>
          </button>}
        </article>}
      </div>}

      {submissionWorkspace && <section className="student-products-source">
        <div><span>Sản phẩm từ phần 6</span><h4>{activity.title}</h4><p>Ảnh và video chỉ hiển thị cho em, giáo viên phụ trách và quản trị viên được phân quyền.</p></div>
        <a href={guideHref}>Xem lại hướng dẫn làm sản phẩm</a>
      </section>}

      {!submissionWorkspace && <section className="practical-submit-zone practical-guide-note">
        <header><div><span>Hướng dẫn thực hành</span><h4>Không yêu cầu nộp bài ở phần này</h4></div></header>
        <p className="practical-submitted-note">Em có thể xem lại các bước bất cứ lúc nào. Khi hoàn thành sản phẩm thực tế, hãy chuyển sang phần 7 để nộp ảnh hoặc video riêng cho giáo viên.</p>
      </section>}

      {submissionWorkspace && isProductActivity && <section className="practical-submit-zone">
        <header><div><span>Khu vực riêng của em</span><h4>{activity.submission ? statusLabel(activity.submission.status) : 'Sẵn sàng khi em hoàn thành'}</h4></div>{activity.submission && <button type="button" className="is-secondary" onClick={() => void openSubmission()}>Xem bài đã nộp</button>}</header>
        {activity.submission?.status === 'redo_requested' && <div className="practical-redo-note"><strong>Giáo viên yêu cầu em làm lại</strong><p>{latestRedoComment?.body ?? 'Mở bài đã nộp để đọc nhận xét chi tiết.'}</p></div>}
        {activity.submission?.status === 'submitted' && <p className="practical-submitted-note">Bài đã được gửi. Em không cần nộp lại trừ khi giáo viên yêu cầu sửa.</p>}
        {readOnlyViewer && <p className="practical-submitted-note">Chế độ xem này chỉ đọc hướng dẫn; không lưu tiến độ và không nộp sản phẩm.</p>}
        {canUpload && <>
          <div className="practical-checklist"><strong>Kiểm tra trước khi nộp</strong>{activity.checklist.map((item) => <label key={item.id}><input type="checkbox" checked={Boolean(checklist[item.id])} onChange={(event) => setChecklist((current) => ({ ...current, [item.id]: event.target.checked }))} /><span>{item.label}</span></label>)}</div>
          <label className="practical-file-picker"><input type="file" accept="image/jpeg,image/png,image/webp,video/mp4" multiple disabled={busy} onChange={(event) => void chooseFiles(event.target.files)} /><span><b>Chọn ảnh hoặc video</b><small>Tối đa 4 ảnh (5 MB/ảnh) và 1 video MP4 (60 giây, 50 MB)</small></span></label>
          {files.length > 0 && <div className="practical-file-list">{files.map((file) => <span key={`${file.name}-${file.size}`}>{file.type.startsWith('video/') ? 'Video' : 'Ảnh'} · {file.name}</span>)}</div>}
          <label className="practical-student-note"><span>Em muốn giới thiệu gì về sản phẩm? <small>(không bắt buộc)</small></span><textarea value={studentNote} maxLength={1000} rows={3} onChange={(event) => setStudentNote(event.target.value)} placeholder="Ví dụ: Em dùng hộp cũ và chọn kích thước 12 × 8 × 5 cm..." /></label>
          <button type="button" className="practical-submit-button" disabled={!canSubmit || busy} onClick={() => void submitProject()}>{busy ? 'Đang xử lý...' : activity.submission?.status === 'redo_requested' ? 'Nộp bài làm mới' : 'Nộp sản phẩm'}</button>
        </>}
        {message && <p className="practical-message" aria-live="polite">{message}</p>}
      </section>}

      {submissionWorkspace && isProductActivity && detailOpen && <section className="practical-detail-drawer" aria-label="Bài thực hành đã nộp">
        <header><div><span>Lịch sử bài làm</span><h4>Hai lần nộp gần nhất</h4></div><button type="button" onClick={() => setDetailOpen(false)} aria-label="Đóng">×</button></header>
        {!detail ? <p>Đang tải bài đã nộp...</p> : <>
          {detail.attempts.map((attempt) => <article key={attempt.id}><header><b>Lần {attempt.attemptNumber}</b><span>{attempt.submittedAt ? new Date(attempt.submittedAt * 1000).toLocaleString('vi-VN') : 'Đang xử lý'}</span></header>{attempt.studentNote && <p>{attempt.studentNote}</p>}<div className="practical-media-grid">{detail.assets.filter((asset) => asset.attemptId === attempt.id).map((asset) => asset.kind === 'video' ? <video key={asset.id} controls preload="metadata" src={asset.url} /> : <img key={asset.id} src={asset.url} alt={asset.fileName} />)}</div><div className="practical-comments">{detail.comments.filter((item) => item.attemptId === attempt.id).map((item) => <p key={item.id} className={item.kind === 'redo_reason' ? 'is-redo' : ''}><b>{item.authorName}</b><span>{item.body}</span></p>)}</div></article>)}
          {detail.submission.latestAttemptId && <div className="practical-comment-box"><textarea rows={2} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Để lại lời nhắn cho giáo viên..." /><button type="button" disabled={busy || !comment.trim()} onClick={() => void sendComment()}>Gửi lời nhắn</button></div>}
        </>}
      </section>}

      {zoomedDiagram && <div className="practical-image-lightbox" role="dialog" aria-modal="true" aria-label="Minh họa phóng to" onClick={() => setZoomedDiagram(null)}>
        <button type="button" onClick={() => setZoomedDiagram(null)} aria-label="Đóng minh họa">×</button>
        <img src={zoomedDiagram.src} alt={zoomedDiagram.alt} onClick={(event) => event.stopPropagation()} />
      </div>}
    </div>
  )
}
