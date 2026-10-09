'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CubeLessonSectionId } from '@/modules/curriculum/domain/cubeLessonJourney'
import { PracticalDomainError, validatePracticalAssets } from '@/modules/practical-project/domain/practicalProject'
import {
  addPracticalComment,
  finalizePracticalAttempt,
  loadPracticalActivities,
  loadPracticalSubmission,
  preparePracticalSubmission,
  uploadPracticalAsset,
  type ActivityState,
  type SubmissionDetail,
} from './practicalApi'
import { StudentProductFeed } from './StudentProductFeed'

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
  studentName,
}: {
  lessonKey: string
  sectionId: CubeLessonSectionId
  assignmentId?: string | null
  viewerMode: boolean
  studentName?: string | null
}) {
  const [activities, setActivities] = useState<ActivityState[]>([])
  const [apiViewerMode, setApiViewerMode] = useState(false)
  const [canComment, setCanComment] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null)
  const [files, setFiles] = useState<File[]>([])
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
      const data = await loadPracticalActivities(lessonKey, assignmentId)
      setApiViewerMode(data.viewerMode)
      setCanComment(data.canComment)
      setActivities(data.activities)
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
    setFiles([])
    setStudentNote('')
    setDetail(null)
    setDetailOpen(false)
    setZoomedDiagram(null)
  }, [activity?.versionId])

  useEffect(() => {
    if (!activity?.submission || activity.submission.status !== 'redo_requested' || (sectionId !== 'student-products' && sectionId !== 'student-showcase')) return
    void openSubmission()
  }, [activity?.submission?.id, activity?.submission?.status, sectionId])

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
      const prepared = await preparePracticalSubmission(endpoint, {
          activityVersionId: activity.versionId,
          assignmentId: assignmentId ?? null,
          checklist: {},
          studentNote: studentNote.trim() || null,
          assets,
      })
      for (let index = 0; index < prepared.uploadIntents.length; index += 1) {
        const intent = prepared.uploadIntents[index]
        const file = files[index]
        if (!file || !intent) throw new Error('Danh sách tệp tải lên đã thay đổi.')
        setMessage(`Đang tải tệp ${index + 1}/${files.length}...`)
        await uploadPracticalAsset(intent, file)
      }
      setMessage('Đang kiểm tra và hoàn tất bài nộp...')
      await finalizePracticalAttempt(prepared.attemptId)
      setMessage('Đã nộp sản phẩm. Giáo viên có thể xem bài của em.')
      setFiles([])
      setStudentNote('')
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
      setDetail(await loadPracticalSubmission(activity.submission.id))
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Chưa tải được bài đã nộp.')
    }
  }

  async function sendComment() {
    if (!activity?.submission?.latestAttemptId || !comment.trim()) return
    setBusy(true)
    try {
      await addPracticalComment(activity.submission.id, activity.submission.latestAttemptId, comment)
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
  const canSubmit = files.length > 0
  const canUpload = submissionWorkspace && !readOnlyViewer
  const showSubmissionComposer = submissionWorkspace && isProductActivity && !readOnlyViewer
  const latestRedoComment = detail?.comments.filter((item) => item.kind === 'redo_reason').at(-1)
  return (
    <div className={`practical-project ${submissionWorkspace ? 'is-student-products' : ''}`}>
      {submissionWorkspace ? <header className="student-products-header">
        <div>
          <h3>Bảng tin sản phẩm sáng tạo</h3>
          <p>Sản phẩm của các bạn cùng học hình khối này. Xem ảnh, video và trao đổi với bạn bè, giáo viên trên từng bài đăng.</p>
        </div>
      </header> : <header className="practical-project-intro">
        <div>
          {activity.eyebrow && <span>{activity.eyebrow}</span>}
          <h3>{activity.title}</h3>
          {activity.summary !== 'Hướng dẫn thực hiện' && <p>{activity.summary}</p>}
        </div>
      </header>}

      {!submissionWorkspace && activity.objective && <section className="practical-objective" aria-label="Mục tiêu">
        <strong>Mục tiêu</strong><p>{activity.objective}</p>
      </section>}

      {!submissionWorkspace && <section className="practical-material-strip" aria-label="Vật liệu cần chuẩn bị">
        <strong>Chuẩn bị</strong>
        <ul>{activity.materials.map((material) => <li key={material}>{material}</li>)}</ul>
      </section>}

      {!submissionWorkspace && <div className="practical-step-layout">
        {activity.summary === 'Hướng dẫn thực hiện' && <div className="practical-step-heading">Hướng dẫn thực hiện</div>}
        <nav aria-label="Các bước hướng dẫn thực hành">
          {activity.steps.map((step, index) => (
            <button key={step.id} type="button" className={selectedStep?.id === step.id ? 'is-active' : ''} onClick={() => setSelectedStepId(step.id)}>
              <span>{index + 1}</span><b>{step.title}</b>
            </button>
          ))}
        </nav>
        {selectedStep && <article className={`practical-step-card ${selectedStep.imageLayout === 'wide' ? 'is-wide-image' : ''}`}>
          <div><small>Bước {activity.steps.findIndex((step) => step.id === selectedStep.id) + 1}</small><h4>{selectedStep.title}</h4><p>{selectedStep.instruction}</p>{selectedStep.tip && <aside><b>Mẹo nhỏ</b>{selectedStep.tip}</aside>}</div>
          {selectedStep.diagram && <button
            type="button"
            className="practical-step-image-button"
            onClick={() => setZoomedDiagram({ src: selectedStep.diagram!, alt: `Minh họa ${selectedStep.title.toLowerCase()}` })}
            aria-label={`Phóng to minh họa ${selectedStep.title.toLowerCase()}`}
          >
            <img src={selectedStep.diagram} alt={`Minh họa ${selectedStep.title.toLowerCase()}`} decoding="async" />
          </button>}
        </article>}
      </div>}

      {submissionWorkspace && isProductActivity && <StudentProductFeed posts={activity.submissions ?? []} studentName={studentName} canComment={canComment} canPost={showSubmissionComposer} activityVersionId={activity.versionId} assignmentId={assignmentId} onChanged={() => void loadActivities()} composer={<section className="practical-submit-zone">
        <header><span className="student-products-composer-avatar" aria-hidden="true">{(studentName || 'Em').trim().slice(0, 1).toUpperCase()}</span><div><h4>{activity.submission?.status === 'redo_requested' ? 'Nộp bài làm mới theo góp ý' : `${studentName?.trim() || 'Em'} ơi, chia sẻ sản phẩm của em nhé!`}</h4><p>Đăng ảnh hoặc video để cùng xem và trao đổi.</p></div></header>
        {activity.submission?.status === 'redo_requested' && <div className="practical-redo-note"><strong>Giáo viên yêu cầu em làm lại</strong><p>{latestRedoComment?.body ?? 'Mở bài đã nộp để đọc nhận xét chi tiết.'}</p></div>}
        {showSubmissionComposer && <>
          <label className="practical-student-note"><span>Giới thiệu sản phẩm <small>(không bắt buộc)</small></span><textarea value={studentNote} maxLength={1000} rows={2} disabled={busy} onChange={(event) => setStudentNote(event.target.value)} placeholder="Em đã làm sản phẩm này như thế nào?" /></label>
          <div className="student-products-composer-footer"><label className="practical-file-picker"><input type="file" accept="image/jpeg,image/png,image/webp,video/mp4" multiple disabled={busy} onChange={(event) => { void chooseFiles(event.target.files); event.currentTarget.value = '' }} /><svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none"><rect x="2.5" y="4" width="19" height="16" rx="2.5" stroke="currentColor" strokeWidth="2" /><circle cx="8" cy="9" r="1.5" fill="currentColor" /><path d="m4 17 5-5 3.5 3 2.5-2 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg><b>Ảnh / video</b></label><button type="button" className="practical-submit-button" disabled={!canSubmit || busy} onClick={() => void submitProject()}>{busy ? 'Đang xử lý...' : activity.submission?.status === 'redo_requested' ? 'Nộp bài làm mới' : 'Đăng bài'}</button></div>
          {files.length > 0 && <div className="practical-file-list">{files.map((file) => <span key={`${file.name}-${file.size}`}>{file.type.startsWith('video/') ? 'Video' : 'Ảnh'} · {file.name}</span>)}</div>}
          <p className="student-products-upload-limit">Tối đa 4 ảnh (5 MB/ảnh) và 1 video MP4 (60 giây, 50 MB)</p>
        </>}
        {readOnlyViewer && !activity.submission && <div className="student-products-feedback-preview"><strong>Phản hồi giáo viên</strong><p>Sau khi em nộp sản phẩm, nhận xét và yêu cầu làm lại sẽ xuất hiện tại khu vực này.</p></div>}
        {message && <p className="practical-message" aria-live="polite">{message}</p>}
      </section>} />}

      {submissionWorkspace && isProductActivity && detailOpen && <section className="practical-detail-drawer" aria-label="Bài thực hành đã nộp">
        <header><div><span>Phản hồi và lịch sử</span><h4>Bài nộp của em</h4></div><button type="button" onClick={() => setDetailOpen(false)} aria-label="Đóng">×</button></header>
        {!detail ? <p>Đang tải bài đã nộp...</p> : <>
          {detail.attempts.map((attempt) => <article key={attempt.id}><header><b>Lần {attempt.attemptNumber}</b><span>{attempt.submittedAt ? new Date(attempt.submittedAt * 1000).toLocaleString('vi-VN') : 'Đang xử lý'}</span></header>{attempt.studentNote && <p>{attempt.studentNote}</p>}<div className="practical-media-grid">{detail.assets.filter((asset) => asset.attemptId === attempt.id).map((asset) => asset.kind === 'video' ? <video key={asset.id} controls preload="metadata" src={asset.url} /> : <img key={asset.id} src={asset.url} alt={asset.fileName} />)}</div><div className="practical-comments">{detail.comments.filter((item) => item.attemptId === attempt.id).map((item) => <p key={item.id} className={item.kind === 'redo_reason' ? 'is-redo' : ''}><b>{item.authorName}</b><span>{item.body}</span></p>)}{detail.comments.filter((item) => item.attemptId === attempt.id).length === 0 && <p className="practical-comments-empty">Chưa có phản hồi cho lần nộp này.</p>}</div></article>)}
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
