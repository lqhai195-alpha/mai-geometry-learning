'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { LessonMathText } from '@/components/learning/LessonMath'

type Problem = { id: string; prompt: string; imageUrl: string; imageFileName: string; updatedAt: number; teacherName: string; targetClassroomIds?: string[] }
type Comment = { id: string; authorName: string; authorRole: string; body: string; createdAt: number }
type Submission = { id: string; answerText: string; fileName: string | null; fileMimeType: string | null; fileUrl: string | null; submittedAt: number; updatedAt: number }
type Response = Submission & { studentId: string; studentName: string; comments: Comment[] }
type ProblemResponse = {
  problems: Problem[]
  problem: Problem | null
  submission: Submission | null
  submissions: Submission[]
  responses: Response[]
  canEditProblem: boolean
  canDeleteProblem: boolean
  submissionCount: number
  problemLocked: boolean
  canSubmit: boolean
  viewerId: string | null
  availableClassrooms: Array<{ id: string; name: string; academicYearId: string }>
}

const MATH_SYMBOLS = [
  { label: '+', insert: '+' }, { label: '−', insert: '−' }, { label: '×', insert: '×' },
  { label: '÷', insert: '÷' }, { label: '=', insert: '=' }, { label: '≈', insert: '≈' },
  { label: '≠', insert: '≠' }, { label: '≤', insert: '≤' }, { label: '≥', insert: '≥' },
  { label: 'a²', insert: '²' }, { label: 'a³', insert: '³' }, { label: '√', insert: '√' },
  { label: 'π', insert: 'π' }, { label: '∠', insert: '∠' }, { label: '⊥', insert: '⊥' },
  { label: '∥', insert: '∥' }, { label: '△', insert: '△' }, { label: '°', insert: '°' },
  { label: '( )', insert: '()' }, { label: 'a/b', insert: 'a/b' },
  { label: 'cm²', insert: 'cm²' }, { label: 'cm³', insert: 'cm³' },
] as const
const ANSWER_FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/bmp', 'video/mp4', 'application/pdf']
const QUESTION_FILE_TYPES = ANSWER_FILE_TYPES.filter((type) => type.startsWith('image/'))
const MAX_ANSWER_FILE_BYTES = 10 * 1024 * 1024
const MAX_VIDEO_FILE_BYTES = 50 * 1024 * 1024
const MAX_QUESTION_FILE_BYTES = 5 * 1024 * 1024

function formatMoment(timestamp: number): string {
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(timestamp * 1000))
}

function ResponseImage({ url, name, onZoom }: { url: string; name: string; onZoom: () => void }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <p className="real-world-response-image-error" role="status">Tệp ảnh này không còn trên máy chủ. Học sinh có thể chọn Chỉnh sửa để tải lại ảnh.</p>
  return <button type="button" className="real-world-response-image" aria-label={'Xem lớn ' + name} onClick={onZoom}>
    <img src={url} alt={name} loading="lazy" onError={() => setFailed(true)} />
  </button>
}

export function RealWorldProblemPanel({ lessonKey, assignmentId, viewerRole }: {
  lessonKey: string
  assignmentId?: string | null
  viewerRole?: 'student' | 'teacher' | 'admin' | null
}) {
  const [data, setData] = useState<ProblemResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [prompt, setPrompt] = useState('')
  const [answer, setAnswer] = useState('')
  const [questionImage, setQuestionImage] = useState<File | null>(null)
  const [answerFile, setAnswerFile] = useState<File | null>(null)
  const [removeFile, setRemoveFile] = useState(false)
  const [selectedProblemId, setSelectedProblemId] = useState<string | null>(null)
  const [creatingProblem, setCreatingProblem] = useState(false)
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({})
  const [postingCommentId, setPostingCommentId] = useState<string | null>(null)
  const [answerOpen, setAnswerOpen] = useState(false)
  const [editingSubmissionId, setEditingSubmissionId] = useState<string | null>(null)
  const [zoomedMedia, setZoomedMedia] = useState<{ url: string; name: string; kind: 'image' | 'video' } | null>(null)
  const [mediaScale, setMediaScale] = useState(1)
  const answerDrafts = useRef<Record<string, string>>({})
  const answerRef = useRef<HTMLTextAreaElement>(null)
  const answerFileRef = useRef<HTMLInputElement>(null)
  const endpoint = `/api/real-world-problems/${encodeURIComponent(lessonKey)}`

  async function load(signal?: AbortSignal, problemId = selectedProblemId) {
    const query = new URLSearchParams()
    if (assignmentId) query.set('assignmentId', assignmentId)
    if (problemId) query.set('problemId', problemId)
    const response = await fetch(`${endpoint}${query.size ? `?${query}` : ''}`, { cache: 'no-store', signal })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(body.error ?? 'Chưa tải được đề bài.')
    const next = body as ProblemResponse
    setData(next)
    setSelectedProblemId(next.problem?.id ?? null)
    setCreatingProblem(false)
    setPrompt(next.problem?.prompt ?? '')
    setAnswer(next.problem ? answerDrafts.current[next.problem.id] ?? '' : '')
    setAnswerFile(null)
    if (answerFileRef.current) answerFileRef.current.value = ''
    setEditingSubmissionId(null)
    setAnswerOpen(false)
    setQuestionImage(null)
    setRemoveFile(false)
  }

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    setNotice(null)
    setData(null)
    setAnswer('')
    setAnswerOpen(false)
    setSelectedProblemId(null)
    setCreatingProblem(false)
    answerDrafts.current = {}
    setAnswerFile(null)
    load(controller.signal, null).catch((reason) => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Chưa tải được đề bài.')
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  // The panel is remounted when the lesson section changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonKey, assignmentId])

  useEffect(() => {
    if (!zoomedMedia) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setZoomedMedia(null) }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [zoomedMedia])

  async function save(form: FormData, successMessage: string) {
    setBusy(true)
    setError(null)
    setNotice(null)
    let stagedObjectKey: string | null = null
    try {
      if (form.has('answerText') && answerFile) {
        const prepared = await fetch(endpoint, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ problemId: data?.problem?.id, assignmentId, fileName: answerFile.name, mimeType: answerFile.type, byteSize: answerFile.size }),
        })
        const upload = await prepared.json().catch(() => ({}))
        if (!prepared.ok) throw new Error(upload.error ?? 'Chưa chuẩn bị được tệp bài làm.')
        stagedObjectKey = upload.objectKey
        const uploaded = await fetch(upload.uploadIntent.url, { method: upload.uploadIntent.method, headers: upload.uploadIntent.headers, body: answerFile })
        if (!uploaded.ok) throw new Error('Chưa tải được tệp bài làm. Em hãy thử lại.')
        form.set('uploadedObjectKey', upload.objectKey)
        form.set('uploadedMimeType', answerFile.type)
        form.set('uploadedFileName', answerFile.name)
        form.set('uploadedByteSize', String(answerFile.size))
      }
      const response = await fetch(endpoint, { method: 'PUT', body: form })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(body.error ?? 'Chưa lưu được. Hãy thử lại.')
      if (form.has('answerText') && !editingSubmissionId && selectedProblemId) delete answerDrafts.current[selectedProblemId]
      await load(undefined, body.problemId ?? selectedProblemId)
      setNotice(successMessage)
    } catch (reason) {
      if (stagedObjectKey) {
        void fetch(endpoint, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ uploadedObjectKey: stagedObjectKey }) }).catch(() => undefined)
      }
      setError(reason instanceof Error ? reason.message : 'Chưa lưu được. Hãy thử lại.')
    } finally {
      setBusy(false)
    }
  }

  async function deleteAnswer(submissionId: string) {
    if (!window.confirm('Xoá bài làm này? Tệp và các bình luận của bài sẽ bị xoá.')) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const response = await fetch(endpoint, {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submissionId, assignmentId }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error ?? 'Chưa xoá được bài làm.')
      await load(undefined, selectedProblemId)
      setNotice('Đã xoá bài làm.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa xoá được bài làm.')
    } finally {
      setBusy(false)
    }
  }

  async function deleteProblem() {
    const problem = data?.problem
    if (!problem || !data?.canDeleteProblem) return
    const submitted = data.submissionCount
    const warning = submitted
      ? `Xoá đề này khỏi danh sách? ${submitted} bài làm đã nộp vẫn được lưu trong phần theo dõi bài làm.`
      : 'Xoá đề này khỏi danh sách?'
    if (!window.confirm(warning)) return
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const response = await fetch(endpoint, {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ problemId: problem.id }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error ?? 'Chưa xoá được đề bài.')
      setSelectedProblemId(null)
      await load(undefined, null)
      setNotice('Đã xoá đề bài khỏi danh sách.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa xoá được đề bài.')
    } finally {
      setBusy(false)
    }
  }

  async function postComment(submissionId: string) {
    const body = (commentDrafts[submissionId] ?? '').trim()
    if (!body) return
    setPostingCommentId(submissionId)
    setError(null)
    try {
      const response = await fetch(`${endpoint}/comments`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submissionId, body, assignmentId }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error ?? 'Chưa gửi được bình luận.')
      setCommentDrafts((current) => ({ ...current, [submissionId]: '' }))
      const query = new URLSearchParams()
      if (assignmentId) query.set('assignmentId', assignmentId)
      if (selectedProblemId) query.set('problemId', selectedProblemId)
      const refreshed = await fetch(`${endpoint}?${query}`, { cache: 'no-store' })
      if (refreshed.ok) setData(await refreshed.json() as ProblemResponse)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa gửi được bình luận.')
    } finally {
      setPostingCommentId(null)
    }
  }

  function insertSymbol(value: string) {
    const field = answerRef.current
    if (!field) return
    const start = field.selectionStart
    const end = field.selectionEnd
    const insertion = value === '()' && start !== end
      ? `(${field.value.slice(start, end)})`
      : value
    if (field.value.length - (end - start) + insertion.length > 12000) {
      setError('Bài trả lời tối đa 12.000 ký tự.')
      return
    }
    setError(null)
    setAnswer((current) => {
      const next = `${current.slice(0, start)}${insertion}${current.slice(end)}`
      if (data?.problem && !editingSubmissionId) answerDrafts.current[data.problem.id] = next
      return next
    })
    requestAnimationFrame(() => {
      field.focus()
      const caret = start + insertion.length - (value === '()' && start === end ? 1 : 0)
      field.setSelectionRange(caret, caret)
    })
  }

  const isTeacher = viewerRole === 'teacher'
  const isEditor = isTeacher || viewerRole === 'admin'
  const canComment = viewerRole === 'student' || (isTeacher && data?.canDeleteProblem)
  const canAnswer = Boolean(viewerRole === 'student' && data?.canSubmit && data.problem && !creatingProblem && !loading)
  const editingSubmission = data?.submissions.find((item) => item.id === editingSubmissionId)
  const existingFile = !removeFile && editingSubmission?.fileName

  const editorForm = isEditor ? <form className="real-world-teacher-form" onSubmit={(event) => {
    event.preventDefault()
    if (!creatingProblem && data?.submissionCount && !window.confirm(`Đề đã có ${data.submissionCount} bài làm. Sửa đề sẽ thay đổi câu hỏi hiển thị cùng các bài làm đó. Tiếp tục?`)) return
    const form = new FormData()
    form.set('prompt', prompt)
    if (creatingProblem) form.set('action', 'create')
    else if (data?.problem) form.set('problemId', data.problem.id)
    if (questionImage) form.set('questionImage', questionImage)
    void save(form, creatingProblem || !data?.problem ? 'Đã đăng đề bài cho học sinh.' : 'Đã cập nhật đề bài cho học sinh.')
  }}>
    <label htmlFor="real-world-prompt">Nội dung câu hỏi</label>
    <textarea id="real-world-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={5} maxLength={4000} disabled={busy} placeholder="Nhập bài toán thực tiễn cho hình khối này..." />
    <p className="real-world-file-note">Đề bài được chia sẻ cho tất cả học sinh trong hệ thống.</p>
    {!creatingProblem && data?.problem?.imageUrl && <img className="real-world-question-image" src={data.problem.imageUrl} alt={'Hình đề bài: ' + data.problem.imageFileName} />}
    <label className="real-world-file-picker">Chọn hình minh họa <input type="file" accept="image/*" disabled={busy} onChange={(event) => {
      const file = event.target.files?.[0] ?? null
      if (file && (!QUESTION_FILE_TYPES.includes(file.type) || file.size > MAX_QUESTION_FILE_BYTES)) {
        setQuestionImage(null)
        setError('Hình đề bài phải là JPG, PNG, WebP, GIF, AVIF hoặc BMP, tối đa 5 MB.')
        event.target.value = ''
        return
      }
      setError(null)
      setQuestionImage(file)
    }} /></label>
    {questionImage && <small>Hình mới: {questionImage.name}</small>}
    <p className="real-world-file-note">JPG, PNG, WebP, GIF, AVIF hoặc BMP · tối đa 5 MB.</p>
    {!creatingProblem && Boolean(data?.submissionCount) && <p className="real-world-file-note">Đề đã có {data?.submissionCount} bài làm. Nếu sửa, câu hỏi mới sẽ hiển thị cùng các bài làm đã nộp.</p>}
    <button className="real-world-primary" type="submit" disabled={busy || prompt.trim().length < 10 || (!questionImage && (creatingProblem || !data?.problem))}>{busy ? 'Đang lưu...' : creatingProblem || !data?.problem ? 'Đăng đề bài' : 'Cập nhật đề bài'}</button>
  </form> : null

  return <div className="real-world-workspace">
    {loading && <p className="real-world-status" role="status">Đang tải đề bài...</p>}
    {error && <p className="real-world-error" role="alert">{error}</p>}
    {notice && <p className="real-world-success" role="status">{notice}</p>}
    <div className="real-world-layout">
      <section className="real-world-block real-world-problem-block" aria-label="Các đề bài">
        {Boolean(data?.problems.length || isTeacher) && <div className="real-world-problem-tabs" role="tablist" aria-label="Chọn đề bài">
          {data?.problems.map((item, index) => <button key={item.id} id={'real-world-problem-tab-' + item.id} type="button" role="tab" aria-controls="real-world-problem-panel" aria-selected={!creatingProblem && data.problem?.id === item.id} className={!creatingProblem && data.problem?.id === item.id ? 'is-active' : ''} disabled={busy || loading} onClick={() => {
            setLoading(true)
            setError(null)
            void load(undefined, item.id).catch((reason) => setError(reason instanceof Error ? reason.message : 'Chưa tải được đề bài.')).finally(() => setLoading(false))
          }}>Đề {index + 1}</button>)}
          {isTeacher && <button id="real-world-problem-tab-new" type="button" role="tab" aria-controls="real-world-problem-panel" aria-selected={creatingProblem} className={creatingProblem ? 'is-active' : ''} disabled={busy} onClick={() => {
            setCreatingProblem(true)
            setPrompt('')
            setQuestionImage(null)
            setError(null)
            setNotice(null)
          }}>+ Thêm đề</button>}
        </div>}
        <div id="real-world-problem-panel" role="tabpanel" aria-labelledby={creatingProblem ? 'real-world-problem-tab-new' : data?.problem ? 'real-world-problem-tab-' + data.problem.id : undefined}>
          {isTeacher && creatingProblem ? editorForm : data?.problem ? <>
            <div className="real-world-question">
              <span className="real-world-owner">Đề của {data.problem.teacherName}</span>
              <p><LessonMathText text={data.problem.prompt} /></p>
              <img src={data.problem.imageUrl} alt={'Hình minh họa đề bài: ' + data.problem.imageFileName} />
            </div>
            {viewerRole === 'student' && <section className="real-world-answer-section" aria-labelledby="real-world-answer-title">
              {!answerOpen ? <button id="real-world-answer-title" type="button" className="real-world-primary" aria-expanded="false" aria-controls="real-world-answer-form" disabled={!canAnswer} onClick={() => { setError(null); setAnswerOpen(true); requestAnimationFrame(() => answerRef.current?.focus()) }}>Trả lời</button> : <>
              <div className="real-world-answer-heading"><h3 id="real-world-answer-title">{editingSubmissionId ? 'Chỉnh sửa bài làm' : 'Trả lời'}</h3><button type="button" className="real-world-answer-collapse" disabled={busy} onClick={() => { setAnswerOpen(false); setEditingSubmissionId(null); setAnswer(answerDrafts.current[data.problem!.id] ?? ''); setAnswerFile(null); setRemoveFile(false) }}>Thu gọn</button></div>
              <form id="real-world-answer-form" className="real-world-answer-form" onSubmit={(event) => {
                event.preventDefault()
                if (!canAnswer) return
                const form = new FormData()
                form.set('answerText', answer)
                form.set('problemId', data.problem!.id)
                if (editingSubmissionId) form.set('submissionId', editingSubmissionId)
                if (assignmentId) form.set('assignmentId', assignmentId)
                if (removeFile) form.set('removeFile', 'true')
                void save(form, editingSubmissionId ? 'Đã cập nhật bài làm.' : 'Đã nộp bài làm mới.')
              }}>
                <div className="real-world-math-toolbar" role="toolbar" aria-label="Ký hiệu toán học cấp 1 và cấp 2">
                  <div>{MATH_SYMBOLS.map((symbol) => <button key={symbol.label} type="button" title={'Chèn ' + symbol.label} aria-label={'Chèn ' + symbol.label} disabled={!canAnswer || busy} onClick={() => insertSymbol(symbol.insert)}>{symbol.label}</button>)}</div>
                </div>
                <textarea ref={answerRef} id="real-world-answer" aria-label="Bài làm của em" value={answer} onChange={(event) => { setAnswer(event.target.value); if (data.problem && !editingSubmissionId) answerDrafts.current[data.problem.id] = event.target.value }} rows={9} maxLength={12000} disabled={!canAnswer || busy} placeholder="Viết cách giải, phép tính và kết luận của em tại đây..." />
                <div className="real-world-answer-actions">
                  <label className={'real-world-file-picker' + (canAnswer && !busy ? '' : ' is-disabled')}>Chèn ảnh, video hoặc PDF<input ref={answerFileRef} type="file" accept="image/*,video/mp4,application/pdf" disabled={!canAnswer || busy} onChange={(event) => {
                    const file = event.target.files?.[0] ?? null
                    if (file && (!ANSWER_FILE_TYPES.includes(file.type) || file.size > (file.type === 'video/mp4' ? MAX_VIDEO_FILE_BYTES : MAX_ANSWER_FILE_BYTES))) {
                      setAnswerFile(null)
                      setError('Ảnh JPG, PNG, WebP, GIF, AVIF, BMP hoặc PDF tối đa 10 MB; video MP4 tối đa 50 MB.')
                      event.target.value = ''
                      return
                    }
                    setError(null)
                    setAnswerFile(file)
                    if (file) setRemoveFile(false)
                  }} /></label>
                  {answerFile && <span>{answerFile.name}</span>}
                  {!answerFile && existingFile && <span>Tệp hiện tại: <a href={editingSubmission?.fileUrl ?? '#'} target="_blank" rel="noreferrer">{existingFile}</a> <button type="button" disabled={busy} onClick={() => setRemoveFile(true)}>Bỏ tệp</button></span>}
                  {removeFile && <button type="button" disabled={busy} onClick={() => setRemoveFile(false)}>Giữ tệp đã nộp</button>}
                </div>
                <p className="real-world-file-note">Ảnh JPG, PNG, WebP, GIF, AVIF, BMP hoặc PDF tối đa 10 MB; video MP4 tối đa 50 MB.</p>
                <div className="real-world-submit-row">
                  {editingSubmission && <small>Đã nộp lúc {formatMoment(editingSubmission.submittedAt)}</small>}
                  <div>{editingSubmissionId && <button type="button" className="real-world-answer-cancel" disabled={busy} onClick={() => {
                    setEditingSubmissionId(null)
                    setAnswer(answerDrafts.current[data.problem!.id] ?? '')
                    setAnswerFile(null)
                    if (answerFileRef.current) answerFileRef.current.value = ''
                    setRemoveFile(false)
                    setError(null)
                  }}>Hủy sửa</button>}<button className="real-world-primary" type="submit" disabled={!canAnswer || busy || (!answer.trim() && !answerFile && (!existingFile || removeFile))}>{busy ? 'Đang nộp...' : editingSubmissionId ? 'Lưu thay đổi' : 'Nộp bài'}</button></div>
                </div>
              </form></>}
            </section>}
            {isEditor && data.canEditProblem && <details className="real-world-editor-details">
              <summary>Chỉnh sửa đề này</summary>
              {editorForm}
              {data.canDeleteProblem && <button type="button" className="real-world-delete-problem" disabled={busy} onClick={() => void deleteProblem()}>Xoá đề này</button>}
            </details>}
          </> : !loading && !error && <div className="real-world-empty"><strong>Chưa có đề bài cho hình khối này</strong><p>Giáo viên sẽ cung cấp câu hỏi và hình minh họa tại đây.</p></div>}
          {isTeacher && !creatingProblem && !data?.problem && editorForm}
        </div>
      </section>

      <aside className="real-world-block real-world-discussion" aria-label="Trao đổi về bài làm">
        <header className="real-world-discussion-header">
          <div><h3>{viewerRole === 'teacher' ? 'Trao đổi bài làm' : 'Trao đổi với giáo viên'}</h3></div>
          <span>{data?.responses.length ?? 0} bài làm</span>
        </header>
        {data?.problem && !creatingProblem ? data.responses.length ? <div className="real-world-responses">
          {data.responses.map((response) => <article className="real-world-response" key={response.id}>
            <header className="real-world-response-header">
              <span className="real-world-response-avatar" aria-hidden="true">{response.studentName.trim().slice(0, 1).toUpperCase()}</span>
              <span className="real-world-response-author"><strong>{response.studentName}{response.studentId === data.viewerId ? ' · Em' : ''}</strong><time>{formatMoment(response.submittedAt)}{response.updatedAt > response.submittedAt ? ' · Đã chỉnh sửa' : ''}</time></span>
              {response.studentId === data.viewerId && <details className="real-world-response-menu"><summary aria-label="Tuỳ chọn bài làm">···</summary><div><button type="button" disabled={busy} onClick={(event) => {
                event.currentTarget.closest('details')?.removeAttribute('open')
                setEditingSubmissionId(response.id)
                setAnswerOpen(true)
                setAnswer(response.answerText)
                setAnswerFile(null)
                if (answerFileRef.current) answerFileRef.current.value = ''
                setRemoveFile(false)
                setError(null)
                requestAnimationFrame(() => answerRef.current?.focus())
              }}>Chỉnh sửa</button><button type="button" className="is-danger" disabled={busy} onClick={() => void deleteAnswer(response.id)}>Xoá bài làm</button></div></details>}
            </header>
            {response.answerText && <p className="real-world-response-text"><LessonMathText text={response.answerText} /></p>}
            {response.fileUrl && response.fileMimeType?.startsWith('image/') && <ResponseImage key={response.fileUrl} url={response.fileUrl} name={response.fileName ?? 'Hình bài làm'} onZoom={() => { setZoomedMedia({ url: response.fileUrl!, name: response.fileName ?? 'Hình bài làm', kind: 'image' }); setMediaScale(1) }} />}
            {response.fileUrl && response.fileMimeType === 'video/mp4' && <div className="real-world-response-video"><video src={response.fileUrl} controls playsInline preload="metadata" aria-label={response.fileName ?? 'Video bài làm'} /><button type="button" onClick={(event) => { const video = event.currentTarget.previousElementSibling; if (video instanceof HTMLVideoElement) video.pause(); setZoomedMedia({ url: response.fileUrl!, name: response.fileName ?? 'Video bài làm', kind: 'video' }) }}>Xem video lớn</button></div>}
            {response.fileUrl && response.fileMimeType === 'application/pdf' && <a className="real-world-response-file" href={response.fileUrl} target="_blank" rel="noreferrer">Mở bài làm PDF: {response.fileName}</a>}
            {response.fileUrl && !response.fileMimeType && <a className="real-world-response-file" href={response.fileUrl} target="_blank" rel="noreferrer">Mở tệp bài làm: {response.fileName}</a>}
            <div className="real-world-comments">
              <span className="real-world-comment-count">{response.comments.length} bình luận</span>
              {response.comments.map((comment) => <p key={comment.id}><strong>{comment.authorName}{comment.authorRole === 'teacher' ? ' · Giáo viên' : ''}</strong><span>{comment.body}</span></p>)}
              {canComment && <form onSubmit={(event) => { event.preventDefault(); void postComment(response.id) }}>
                <input aria-label={'Bình luận bài làm của ' + response.studentName} value={commentDrafts[response.id] ?? ''} onChange={(event) => setCommentDrafts((current) => ({ ...current, [response.id]: event.target.value }))} maxLength={1200} placeholder="Viết bình luận..." disabled={postingCommentId === response.id} />
                <button type="submit" disabled={postingCommentId === response.id || !(commentDrafts[response.id] ?? '').trim()}>Gửi</button>
              </form>}
            </div>
          </article>)}
        </div> : <div className="real-world-discussion-empty"><strong>Chưa có bài làm cho đề này</strong><p>Khi học sinh nộp bài, phần nhận xét và trao đổi sẽ hiển thị tại đây.</p></div> : <div className="real-world-discussion-empty"><strong>Chọn một đề để trao đổi</strong><p>Bài làm và bình luận được lưu riêng cho từng đề.</p></div>}
      </aside>
    </div>

    {zoomedMedia && createPortal(<div className="real-world-media-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setZoomedMedia(null) }}>
      <section className="real-world-media-dialog" role="dialog" aria-modal="true" aria-label={'Xem lớn ' + zoomedMedia.name}>
        <header><strong>{zoomedMedia.name}</strong><div>{zoomedMedia.kind === 'image' && <><button type="button" aria-label="Thu nhỏ hình" disabled={mediaScale <= .5} onClick={() => setMediaScale((scale) => Math.max(.5, scale - .25))}>−</button><span>{Math.round(mediaScale * 100)}%</span><button type="button" aria-label="Phóng to hình" disabled={mediaScale >= 3} onClick={() => setMediaScale((scale) => Math.min(3, scale + .25))}>+</button></>}<button type="button" aria-label="Đóng hình phóng to" onClick={() => setZoomedMedia(null)}>×</button></div></header>
        <div className="real-world-media-stage">{zoomedMedia.kind === 'video' ? <video src={zoomedMedia.url} controls playsInline autoPlay /> : <img src={zoomedMedia.url} alt={zoomedMedia.name} style={{ width: `${mediaScale * 100}%`, maxHeight: mediaScale <= 1 ? '100%' : 'none' }} />}</div>
      </section>
    </div>, document.body)}
  </div>
}
