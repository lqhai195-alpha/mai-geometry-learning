'use client'

import { useEffect, useRef, useState } from 'react'

type Problem = { id: string; prompt: string; imageUrl: string; imageFileName: string; updatedAt: number }
type Submission = { answerText: string; fileName: string | null; fileUrl: string | null; submittedAt: number }
type ProblemResponse = {
  problem: Problem | null
  submission: Submission | null
  canEditProblem: boolean
  problemLocked: boolean
  canSubmit: boolean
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
const ANSWER_FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const QUESTION_FILE_TYPES = ANSWER_FILE_TYPES.filter((type) => type !== 'application/pdf')
const MAX_ANSWER_FILE_BYTES = 10 * 1024 * 1024
const MAX_QUESTION_FILE_BYTES = 5 * 1024 * 1024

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
  const answerRef = useRef<HTMLTextAreaElement>(null)
  const endpoint = `/api/real-world-problems/${encodeURIComponent(lessonKey)}`

  async function load(signal?: AbortSignal) {
    const query = new URLSearchParams()
    if (assignmentId) query.set('assignmentId', assignmentId)
    const response = await fetch(`${endpoint}${query.size ? `?${query}` : ''}`, { cache: 'no-store', signal })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(body.error ?? 'Chưa tải được đề bài.')
    const next = body as ProblemResponse
    setData(next)
    setPrompt(next.problem?.prompt ?? '')
    setAnswer(next.submission?.answerText ?? '')
    setAnswerFile(null)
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
    setAnswerFile(null)
    load(controller.signal).catch((reason) => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Chưa tải được đề bài.')
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  // The panel is remounted when the lesson section changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonKey, assignmentId])

  async function save(form: FormData, successMessage: string) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const response = await fetch(endpoint, { method: 'PUT', body: form })
      const body = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(body.error ?? 'Chưa lưu được. Hãy thử lại.')
      await load()
      setNotice(successMessage)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa lưu được. Hãy thử lại.')
    } finally {
      setBusy(false)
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
    setAnswer((current) => `${current.slice(0, start)}${insertion}${current.slice(end)}`)
    requestAnimationFrame(() => {
      field.focus()
      const caret = start + insertion.length - (value === '()' && start === end ? 1 : 0)
      field.setSelectionRange(caret, caret)
    })
  }

  const isTeacher = viewerRole === 'teacher' && data?.canEditProblem
  const canAnswer = Boolean(viewerRole === 'student' && data?.canSubmit && data.problem)
  const existingFile = !removeFile && data?.submission?.fileName

  return <div className="real-world-workspace">
    <p className="real-world-intro">Quan sát tình huống, chọn cách giải và trình bày lập luận của em.</p>
    {loading && <p className="real-world-status" role="status">Đang tải đề bài...</p>}
    {error && <p className="real-world-error" role="alert">{error}</p>}
    {notice && <p className="real-world-success" role="status">{notice}</p>}

    <section className="real-world-block">
      <h3 className="real-world-section-title">Đề bài</h3>
      {isTeacher ? <form className="real-world-teacher-form" onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData()
        form.set('prompt', prompt)
        if (questionImage) form.set('questionImage', questionImage)
        void save(form, 'Đã cập nhật đề bài cho học sinh.')
      }}>
        <label htmlFor="real-world-prompt">Nội dung câu hỏi</label>
        <textarea id="real-world-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} rows={5} maxLength={4000} disabled={busy || data.problemLocked} placeholder="Nhập bài toán thực tiễn cho hình khối này..." />
        {data.problem?.imageUrl && <img className="real-world-question-image" src={data.problem.imageUrl} alt={`Hình đề bài: ${data.problem.imageFileName}`} />}
        <label className="real-world-file-picker">Chọn hình minh họa <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || data.problemLocked} onChange={(event) => {
          const file = event.target.files?.[0] ?? null
          if (file && (!QUESTION_FILE_TYPES.includes(file.type) || file.size > MAX_QUESTION_FILE_BYTES)) {
            setQuestionImage(null)
            setError('Hình đề bài phải là JPG, PNG hoặc WebP, tối đa 5 MB.')
            event.target.value = ''
            return
          }
          setError(null)
          setQuestionImage(file)
        }} /></label>
        {questionImage && <small>Hình mới: {questionImage.name}</small>}
        <p className="real-world-file-note">JPG, PNG hoặc WebP · tối đa 5 MB. Đề và hình sẽ hiển thị cho học sinh của cô trong bài học này.</p>
        {data.problemLocked && <p className="real-world-file-note">Đề đã có bài nộp nên được giữ nguyên để bài làm của học sinh luôn khớp với câu hỏi.</p>}
        <button className="real-world-primary" type="submit" disabled={busy || data.problemLocked || prompt.trim().length < 10 || (!questionImage && !data.problem)}>{busy ? 'Đang lưu...' : data.problem ? 'Cập nhật đề bài' : 'Đăng đề bài'}</button>
      </form> : data?.problem ? <div className="real-world-question"><p>{data.problem.prompt}</p><img src={data.problem.imageUrl} alt={`Hình minh họa đề bài: ${data.problem.imageFileName}`} /></div> : !loading && !error && <div className="real-world-empty"><strong>Chưa có đề bài cho hình khối này</strong><p>Giáo viên sẽ cung cấp câu hỏi và hình minh họa tại đây.</p></div>}
    </section>

    <section className="real-world-block real-world-answer">
      <h3 className="real-world-section-title">Trả lời</h3>
      <p className="real-world-answer-guidance">Các em nộp bài bằng cách gửi tệp hoặc gõ vào ô bên dưới.</p>
      <form onSubmit={(event) => {
        event.preventDefault()
        if (!canAnswer) return
        const form = new FormData()
        form.set('answerText', answer)
        if (assignmentId) form.set('assignmentId', assignmentId)
        if (answerFile) form.set('answerFile', answerFile)
        if (removeFile) form.set('removeFile', 'true')
        void save(form, 'Đã nộp bài. Em có thể chỉnh sửa và nộp lại khi cần.')
      }}>
        <div className="real-world-math-toolbar" role="toolbar" aria-label="Ký hiệu toán học cấp 1 và cấp 2">
          <div>{MATH_SYMBOLS.map((symbol) => <button key={symbol.label} type="button" title={`Chèn ${symbol.label}`} aria-label={`Chèn ${symbol.label}`} disabled={!canAnswer || busy} onClick={() => insertSymbol(symbol.insert)}>{symbol.label}</button>)}</div>
        </div>
        <textarea ref={answerRef} id="real-world-answer" aria-label="Bài làm của em" value={answer} onChange={(event) => setAnswer(event.target.value)} rows={9} maxLength={12000} disabled={!canAnswer || busy} placeholder="Viết cách giải, phép tính và kết luận của em tại đây..." />
        <div className="real-world-answer-actions">
          <label className={`real-world-file-picker${canAnswer && !busy ? '' : ' is-disabled'}`}>Chèn hình hoặc tệp<input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" disabled={!canAnswer || busy} onChange={(event) => {
            const file = event.target.files?.[0] ?? null
            if (file && (!ANSWER_FILE_TYPES.includes(file.type) || file.size > MAX_ANSWER_FILE_BYTES)) {
              setAnswerFile(null)
              setError('Tệp bài làm phải là ảnh hoặc PDF, tối đa 10 MB.')
              event.target.value = ''
              return
            }
            setError(null)
            setAnswerFile(file)
            if (file) setRemoveFile(false)
          }} /></label>
          {answerFile && <span>{answerFile.name}</span>}
          {!answerFile && existingFile && <span>Tệp đã nộp: <a href={data?.submission?.fileUrl ?? '#'} target="_blank" rel="noreferrer">{existingFile}</a> <button type="button" disabled={busy} onClick={() => setRemoveFile(true)}>Bỏ tệp</button></span>}
          {removeFile && <button type="button" disabled={busy} onClick={() => setRemoveFile(false)}>Giữ tệp đã nộp</button>}
        </div>
        <p className="real-world-file-note">Có thể nộp ảnh hoặc PDF, tối đa 10 MB. Em chỉ cần chọn một trong hai cách: gõ lời giải hoặc gửi tệp.</p>
        <div className="real-world-submit-row">
          {data?.submission && <small>Đã nộp lúc {new Date(data.submission.submittedAt * 1000).toLocaleString('vi-VN')}</small>}
          <button className="real-world-primary" type="submit" disabled={!canAnswer || busy || (!answer.trim() && !answerFile && (!existingFile || removeFile))}>{busy ? 'Đang nộp...' : data?.submission ? 'Cập nhật bài làm' : 'Nộp bài'}</button>
        </div>
      </form>
    </section>
  </div>
}
