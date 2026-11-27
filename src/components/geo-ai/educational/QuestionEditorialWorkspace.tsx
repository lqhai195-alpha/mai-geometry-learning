'use client'

import { useEffect, useState } from 'react'
import type { EditableQuestion } from '@/modules/assessment/domain/questionEditorial'
import { MathPrompt } from './MathPrompt'
import { QuestionAssetFigure } from '@/components/assessment/QuestionAssetFigure'
import styles from './QuestionEditorialWorkspace.module.css'

export type EditorialSource = {
  id: string
  source: 'exercise_bank' | 'teacher_exercises' | 'teacher_docx'
  shapeKey: string
  gradeLevel?: number
  topic: string
  practiceTopicCode?: string
  questionType: string
  difficulty?: string
  prompt: string
  options?: string[] | null
  answer: string
  explanation?: string
  hint?: string
  assetSpec?: Record<string, unknown> | null
  status?: string
}

type Entry = {
  id: string
  scope: 'shared' | 'personal'
  targetId: string | null
  authorId: string
  state: string
  version: number | null
  createdAt: number
  payload: { question?: EditableQuestion }
}

type EditorMode = 'new-shared' | 'new-personal' | 'edit-shared' | 'edit-personal' | 'copy-personal' | 'suggest-shared' | 'draft'

const SHAPES = [
  ['cube', 'Hình lập phương', 7], ['rectangular_prism', 'Hình hộp chữ nhật', 7],
  ['triangular_prism', 'Lăng trụ tam giác', 7], ['quadrilateral_prism', 'Lăng trụ tứ giác', 7],
  ['triangular_pyramid', 'Chóp tam giác đều', 8], ['square_pyramid', 'Chóp tứ giác đều', 8],
  ['cylinder', 'Hình trụ', 9], ['cone', 'Hình nón', 9], ['sphere', 'Hình cầu', 9],
] as const

const TOPICS = [
  ['fundamentals', 'Nhận biết'], ['structure', 'Cấu tạo'], ['spatial', 'Không gian'],
  ['formula', 'Công thức'], ['direct_calculation', 'Tính trực tiếp'],
  ['inverse_calculation', 'Tính ngược'], ['units_estimation', 'Đơn vị'],
  ['real_world', 'Vận dụng thực tế'], ['reasoning', 'Lập luận'],
] as const

function draftQuestion(source?: EditorialSource | null): EditableQuestion {
  const shapeKey = source?.shapeKey ?? 'cube'
  const options = Array.isArray(source?.options)
    ? [0, 1, 2, 3].map((index) => typeof source.options?.[index] === 'string' ? source.options[index]! : '')
    : ['', '', '', '']
  const answerIndex = options.findIndex((option) => option && (source?.answer === option || source?.answer?.endsWith(option)))
  return {
    shapeKey: shapeKey as EditableQuestion['shapeKey'],
    gradeLevel: (source?.gradeLevel ?? SHAPES.find(([key]) => key === shapeKey)?.[2] ?? 7) as 7 | 8 | 9,
    topic: (['recognition', 'objects', 'formulas', 'custom'].includes(source?.topic ?? '') ? source!.topic : 'custom') as EditableQuestion['topic'],
    practiceTopicCode: (TOPICS.some(([key]) => key === source?.practiceTopicCode) ? source!.practiceTopicCode : 'fundamentals') as EditableQuestion['practiceTopicCode'],
    questionType: source?.questionType === 'choice_blank' ? 'choice_blank' : 'choice',
    difficulty: (['easy', 'medium', 'hard'].includes(source?.difficulty ?? '') ? source!.difficulty : 'medium') as EditableQuestion['difficulty'],
    prompt: source?.prompt ?? '', options,
    answerIndex: answerIndex >= 0 ? answerIndex : 0,
    explanation: source?.explanation ?? '', hint: source?.hint ?? '',
  }
}

export function QuestionEditorialWorkspace({
  role, source, mode, onClose, onChange,
}: {
  role: 'admin' | 'teacher'
  source: EditorialSource | null
  mode: EditorMode | null
  onClose: () => void
  onChange: () => void
}) {
  const [entries, setEntries] = useState<Entry[]>([])
  const [draft, setDraft] = useState<EditableQuestion>(() => draftQuestion(source))
  const [entryId, setEntryId] = useState<string | null>(null)
  const [activeMode, setActiveMode] = useState<EditorMode | null>(mode)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function reloadEntries() {
    const response = await fetch('/api/question-editorial', { cache: 'no-store' })
    if (response.ok) setEntries((await response.json()).entries ?? [])
  }
  useEffect(() => { void reloadEntries() }, [])
  useEffect(() => {
    setActiveMode(mode)
    setDraft(draftQuestion(source))
    setEntryId(null)
    setError(null)
  }, [mode, source])

  const scope = activeMode?.includes('personal') ? 'personal' : activeMode === 'draft'
    ? entries.find((entry) => entry.id === entryId)?.scope ?? 'shared' : 'shared'
  const targetId = activeMode === 'edit-shared' || activeMode === 'edit-personal' || activeMode === 'suggest-shared'
    ? source?.id : null

  async function submit(action: 'save' | 'publish' | 'suggest') {
    if (!activeMode) return
    setBusy(true)
    setError(null)
    try {
      if (entryId) {
        if (action === 'suggest') throw new Error('Đề xuất đã gửi không thể gửi lại.')
        const response = await fetch(`/api/question-editorial/${entryId}`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'save', question: draft }),
        })
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.error ?? 'Không lưu được bản nháp.')
        if (action === 'publish') {
          const published = await fetch(`/api/question-editorial/${entryId}`, {
            method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'publish' }),
          })
          const result = await published.json()
          if (!published.ok) throw new Error(result.error ?? 'Không công bố được câu hỏi.')
        }
      } else {
        const suggested = action === 'suggest' || activeMode === 'suggest-shared'
        const response = await fetch('/api/question-editorial', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scope, targetId, question: draft, suggested }),
        })
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.error ?? 'Không lưu được câu hỏi.')
        if (action === 'publish') {
          const published = await fetch(`/api/question-editorial/${payload.id}`, {
            method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'publish' }),
          })
          const result = await published.json()
          if (!published.ok) throw new Error(result.error ?? 'Bản nháp đã lưu nhưng chưa công bố được.')
        }
      }
      await reloadEntries()
      onChange()
      setActiveMode(null)
      onClose()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không lưu được câu hỏi.')
    } finally { setBusy(false) }
  }

  async function actOnEntry(entry: Entry, action: 'publish' | 'reject') {
    setBusy(true)
    setError(null)
    try {
      const response = await fetch(`/api/question-editorial/${entry.id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error ?? 'Không xử lý được bản nháp.')
      await reloadEntries()
      onChange()
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Không xử lý được.') }
    finally { setBusy(false) }
  }

  const pending = entries.filter((entry) => entry.state === 'draft' || entry.state === 'suggested')
  const history = entries.filter((entry) => entry.state !== 'draft' && entry.state !== 'suggested').slice(0, 20)
  return <>
    <div className={styles.toolbar}>
      <button type="button" onClick={() => { setActiveMode(role === 'admin' ? 'new-shared' : 'new-personal'); setDraft(draftQuestion()); setEntryId(null) }}>
        + Thêm câu {role === 'admin' ? 'vào kho chung' : 'của tôi'}
      </button>
      <span>{pending.length} bản nháp / đề xuất đang chờ</span>
    </div>
    {pending.length > 0 && <section className={styles.queue} aria-label="Bản nháp và đề xuất">
      <h2>Bản nháp và đề xuất</h2>
      {pending.map((entry) => <div key={entry.id} className={styles.entry}>
        <div><strong>{entry.payload.question?.prompt ?? 'Câu chưa có nội dung'}</strong><small>{entry.state === 'suggested' ? 'Đề xuất sửa kho chung' : 'Bản nháp'} · {entry.scope === 'shared' ? 'Kho chung' : 'Câu riêng'}</small></div>
        {(entry.state === 'draft' || role === 'admin') && <button type="button" onClick={() => { setDraft(entry.payload.question ?? draftQuestion()); setEntryId(entry.id); setActiveMode('draft'); setError(null) }}>Mở</button>}
        {(entry.state === 'draft' && (role === 'admin' || entry.scope === 'personal')) && <button type="button" disabled={busy} onClick={() => void actOnEntry(entry, 'publish')}>Công bố</button>}
        {entry.state === 'suggested' && role === 'admin' && <>
          <button type="button" disabled={busy} onClick={() => void actOnEntry(entry, 'publish')}>Duyệt</button>
          <button type="button" disabled={busy} onClick={() => void actOnEntry(entry, 'reject')}>Từ chối</button>
        </>}
      </div>)}
    </section>}
    {history.length > 0 && <details className={styles.history}><summary>Lịch sử biên tập ({history.length} gần nhất)</summary>{history.map((entry) => <p key={entry.id}><b>{entry.state === 'published' ? 'Đã công bố' : entry.state === 'rejected' ? 'Đã từ chối' : entry.state === 'restored' ? 'Đã khôi phục' : 'Đã ngừng dùng'}</b> · {entry.payload.question?.prompt ?? 'Câu hỏi'} · {new Date(entry.createdAt * 1000).toLocaleDateString('vi-VN')}</p>)}</details>}
    {error && !activeMode && <p className={styles.error} role="alert">{error}</p>}
    {activeMode && <div className={styles.backdrop} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) { setActiveMode(null); onClose() } }}>
      <section className={styles.dialog} role="dialog" aria-modal="true" aria-label="Biên tập câu hỏi">
        <header><div><span>Kho đề · {scope === 'shared' ? 'Kho chung' : 'Câu riêng'}</span><h2>{activeMode === 'suggest-shared' ? 'Đề xuất chỉnh sửa' : entryId ? 'Sửa bản nháp' : targetId ? 'Sửa câu hỏi' : 'Thêm câu hỏi'}</h2></div><button type="button" onClick={() => { setActiveMode(null); onClose() }} disabled={busy} aria-label="Đóng">×</button></header>
        <div className={styles.columns}>
          <form className={styles.form} onSubmit={(event) => { event.preventDefault(); void submit(activeMode === 'suggest-shared' ? 'suggest' : 'publish') }}>
            <label>Hình khối<select value={draft.shapeKey} disabled={Boolean(targetId || entryId)} onChange={(event) => { const found = SHAPES.find(([key]) => key === event.target.value); if (found) setDraft((item) => ({ ...item, shapeKey: found[0], gradeLevel: found[2] })) }}>{SHAPES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
            <div className={styles.pair}><label>Mức độ<select value={draft.difficulty} onChange={(event) => setDraft((item) => ({ ...item, difficulty: event.target.value as EditableQuestion['difficulty'] }))}><option value="easy">Dễ</option><option value="medium">Trung bình</option><option value="hard">Khó</option></select></label><label>Dạng câu<select value={draft.questionType} onChange={(event) => setDraft((item) => ({ ...item, questionType: event.target.value as EditableQuestion['questionType'] }))}><option value="choice">Trắc nghiệm</option><option value="choice_blank">Điền khuyết trắc nghiệm</option></select></label></div>
            <label>Nhóm kiến thức<select value={draft.practiceTopicCode} onChange={(event) => setDraft((item) => ({ ...item, practiceTopicCode: event.target.value as EditableQuestion['practiceTopicCode'] }))}>{TOPICS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
            <label>Đề bài<textarea rows={4} value={draft.prompt} onChange={(event) => setDraft((item) => ({ ...item, prompt: event.target.value }))} placeholder="Viết câu hỏi; dùng [[blank]] một lần nếu chọn dạng điền khuyết" /></label>
            <fieldset><legend>Chọn đáp án đúng</legend>{draft.options.map((option, index) => <label key={index} className={styles.option}><input type="radio" name="correct-option" checked={draft.answerIndex === index} onChange={() => setDraft((item) => ({ ...item, answerIndex: index }))} aria-label={`Đáp án ${'ABCD'[index]} đúng`} /><span>{'ABCD'[index]}</span><input value={option} onChange={(event) => setDraft((item) => ({ ...item, options: item.options.map((value, position) => position === index ? event.target.value : value) }))} placeholder={`Phương án ${'ABCD'[index]}`} /></label>)}</fieldset>
            <label>Lời giải<textarea rows={3} value={draft.explanation} onChange={(event) => setDraft((item) => ({ ...item, explanation: event.target.value }))} /></label>
            <label>Gợi ý<textarea rows={2} value={draft.hint} onChange={(event) => setDraft((item) => ({ ...item, hint: event.target.value }))} /></label>
            {source?.assetSpec && <p className={styles.note}>{scope === 'personal' ? 'Bản sao chỉ lấy nội dung chữ; hình minh họa của kho chung chưa được chuyển sang câu riêng.' : 'Hình minh họa hiện có được giữ nguyên. Nếu nội dung mới không còn khớp hình, hãy ngừng dùng câu cũ và tạo câu mới phù hợp.'}</p>}
            {error && <p className={styles.error} role="alert">{error}</p>}
            <div className={styles.actions}><button type="button" disabled={busy} onClick={() => { setActiveMode(null); onClose() }}>Hủy</button>{activeMode !== 'suggest-shared' && <button type="button" disabled={busy} onClick={() => void submit('save')}>Lưu nháp</button>}<button type="submit" disabled={busy}>{busy ? 'Đang lưu...' : activeMode === 'suggest-shared' ? 'Gửi đề xuất' : 'Công bố'}</button></div>
          </form>
          <aside className={styles.preview}><span>Xem trước như học sinh</span><MathPrompt text={draft.prompt || 'Đề bài sẽ hiện tại đây.'} />{scope === 'shared' && source?.assetSpec && <QuestionAssetFigure assetSpec={source.assetSpec} />}{draft.options.map((option, index) => <p key={index} className={index === draft.answerIndex ? styles.correct : ''}><b>{'ABCD'[index]}.</b> {option || 'Phương án chưa nhập'}</p>)}<hr /><strong>Lời giải</strong><MathPrompt text={draft.explanation || 'Lời giải sẽ hiện tại đây.'} /></aside>
        </div>
      </section>
    </div>}
  </>
}
