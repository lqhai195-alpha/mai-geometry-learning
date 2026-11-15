'use client'

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'
import type { CubeLessonSectionId } from '@/modules/curriculum/domain/cubeLessonJourney'
import { createSseParser } from '@/modules/ai-tutor/stream'

type Message = { role: 'user' | 'assistant'; content: string }
type Position = { x: number; y: number }
type Conversation = { id: string; title: string; lessonKey: CoreLessonKey; sectionId: CubeLessonSectionId; createdAt: number; updatedAt: number }

const SUGGESTIONS = [
  'Giải thích phần này đơn giản hơn',
  'Công thức này được suy ra như thế nào?',
  'Cho em một ví dụ gần gũi',
]

export function AiTutorChat({ lessonKey, lessonTitle, sectionId, sectionTitle }: {
  lessonKey: CoreLessonKey
  lessonTitle: string
  sectionId: CubeLessonSectionId
  sectionTitle: string
}) {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState<Position | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const dragRef = useRef<{ x: number; y: number; start: Position; moved: boolean } | null>(null)
  const suppressClickRef = useRef(false)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setHistoryLoading(true)
    void fetch('/api/student/tutor/conversations', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Chưa tải được lịch sử chat.')
        return response.json() as Promise<{ conversations: Conversation[] }>
      })
      .then(({ conversations: items }) => { if (!cancelled) setConversations(items) })
      .catch(() => { if (!cancelled) setError('Chưa tải được lịch sử chat. Hãy mở lại để thử lại.') })
      .finally(() => { if (!cancelled) setHistoryLoading(false) })
    return () => { cancelled = true }
  }, [open])

  useEffect(() => {
    const saved = window.localStorage.getItem('mai-ai-tutor-position')
    if (saved) {
      try {
        const value = JSON.parse(saved) as Position
        if (Number.isFinite(value.x) && Number.isFinite(value.y)) setPosition(clampPosition(value))
      } catch { /* Ignore an invalid saved position. */ }
    }
    const onResize = () => setPosition((current) => current ? clampPosition(current) : null)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      requestAnimationFrame(() => inputRef.current?.focus())
    } else if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, status])

  useEffect(() => () => abortRef.current?.abort(), [])

  function onPointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return
    const rect = event.currentTarget.getBoundingClientRect()
    dragRef.current = { x: event.clientX, y: event.clientY, start: { x: rect.left, y: rect.top }, moved: false }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current
    if (!drag) return
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    if (Math.hypot(dx, dy) > 5) drag.moved = true
    if (drag.moved) setPosition(clampPosition({ x: drag.start.x + dx, y: drag.start.y + dy }))
  }

  function onPointerUp(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current
    if (!drag) return
    if (drag.moved) {
      suppressClickRef.current = true
      const next = clampPosition({ x: drag.start.x + event.clientX - drag.x, y: drag.start.y + event.clientY - drag.y })
      setPosition(next)
      window.localStorage.setItem('mai-ai-tutor-position', JSON.stringify(next))
      window.setTimeout(() => { suppressClickRef.current = false }, 0)
    }
    dragRef.current = null
  }

  function onButtonKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const offsets: Record<string, Position> = {
      ArrowLeft: { x: -16, y: 0 }, ArrowRight: { x: 16, y: 0 },
      ArrowUp: { x: 0, y: -16 }, ArrowDown: { x: 0, y: 16 },
    }
    const offset = offsets[event.key]
    if (!offset) return
    event.preventDefault()
    const rect = buttonRef.current?.getBoundingClientRect()
    if (!rect) return
    const next = clampPosition({ x: rect.left + offset.x, y: rect.top + offset.y })
    setPosition(next)
    window.localStorage.setItem('mai-ai-tutor-position', JSON.stringify(next))
  }

  function newConversation() {
    if (busy) return
    setActiveConversation(null)
    setMessages([])
    setQuestion('')
    setError('')
    setHistoryOpen(false)
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  async function openConversation(conversation: Conversation) {
    if (busy) return
    setHistoryLoading(true)
    setError('')
    try {
      const response = await fetch(`/api/student/tutor/conversations/${conversation.id}`, { cache: 'no-store' })
      if (!response.ok) throw new Error('Chưa mở được đoạn chat này.')
      const payload = await response.json() as { conversation: Conversation & { messages: Message[] } }
      setActiveConversation(conversation)
      setMessages(payload.conversation.messages)
      setQuestion('')
      setHistoryOpen(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa mở được đoạn chat này.')
    } finally {
      setHistoryLoading(false)
    }
  }

  async function deleteConversation(conversation: Conversation) {
    if (busy) return
    if (!window.confirm(`Xóa đoạn chat “${conversation.title}”? Thao tác này không thể hoàn tác.`)) return
    try {
      const response = await fetch(`/api/student/tutor/conversations/${conversation.id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error('Chưa xóa được đoạn chat này.')
      setConversations((current) => current.filter((item) => item.id !== conversation.id))
      if (activeConversation?.id === conversation.id) newConversation()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa xóa được đoạn chat này.')
    }
  }

  async function send(text = question) {
    const value = text.trim()
    if (!value || busy || historyLoading) return
    const history = messages.slice(-6).filter((message) => message.content.trim()).map((message) => ({ ...message, content: message.content.slice(0, 2000) }))
    const conversationId = activeConversation?.id ?? crypto.randomUUID()
    const conversationLessonKey = activeConversation?.lessonKey ?? lessonKey
    const conversationSectionId = activeConversation?.sectionId ?? sectionId
    setMessages((current) => [...current, { role: 'user', content: value }, { role: 'assistant', content: '' }])
    setQuestion('')
    setError('')
    setStatus('Đang xem bài học...')
    setBusy(true)
    const controller = new AbortController()
    abortRef.current = controller
    let answer = ''
    try {
      const response = await fetch('/api/student/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonKey: conversationLessonKey, sectionId: conversationSectionId, question: value, history }),
        signal: controller.signal,
      })
      if (!response.ok) {
        const payload = await response.json().catch(() => ({})) as { error?: string }
        throw new Error(payload.error ?? 'Chưa thể kết nối với gia sư AI.')
      }
      if (!response.body) throw new Error('Trình duyệt chưa hỗ trợ trả lời trực tiếp.')
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let streamError = ''
      const parser = createSseParser((event, data) => {
        let content = ''
        try { content = JSON.parse(data) as string } catch { return }
        if (event === 'status') setStatus(content)
        if (event === 'error') streamError = content
        if (event === 'delta') {
          answer += content
          setStatus('')
          setMessages((current) => current.map((message, index) => index === current.length - 1
            ? { role: 'assistant', content: answer }
            : message))
        }
      })
      while (true) {
        const { done, value: chunk } = await reader.read()
        if (done) break
        parser.push(decoder.decode(chunk, { stream: true }))
      }
      parser.push(decoder.decode())
      parser.finish()
      if (streamError) throw new Error(streamError)
      if (!answer) throw new Error('Gia sư AI chưa tạo được câu trả lời. Em thử lại nhé.')
    } catch (reason) {
      if (controller.signal.aborted) {
        if (!answer) {
          setMessages((current) => current.slice(0, -2))
          setQuestion(value)
        }
      } else {
        setError(reason instanceof Error ? reason.message : 'Đã có lỗi khi trả lời.')
        if (!answer) {
          setMessages((current) => current.slice(0, -2))
          setQuestion(value)
        }
      }
    } finally {
      if (answer) {
        const completeMessages = [...messages, { role: 'user' as const, content: value }, { role: 'assistant' as const, content: answer }].slice(-40)
        try {
          const saved = await fetch(`/api/student/tutor/conversations/${conversationId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ lessonKey: conversationLessonKey, sectionId: conversationSectionId, messages: completeMessages }),
          })
          if (!saved.ok) throw new Error('Câu trả lời đã hiện nhưng chưa lưu được lịch sử. Hãy thử hỏi tiếp để lưu lại.')
          const payload = await saved.json() as { conversation: Conversation }
          const item = { ...payload.conversation, createdAt: activeConversation?.createdAt ?? payload.conversation.createdAt }
          setActiveConversation(item)
          setConversations((current) => [item, ...current.filter((entry) => entry.id !== item.id)].slice(0, 100))
        } catch (reason) {
          setError(reason instanceof Error ? reason.message : 'Chưa lưu được lịch sử chat.')
        }
      }
      abortRef.current = null
      setStatus('')
      setBusy(false)
    }
  }

  return <>
    <button
      ref={buttonRef}
      type="button"
      className="ai-tutor-launcher"
      style={position ? { left: position.x, top: position.y, right: 'auto', bottom: 'auto' } : undefined}
      aria-label="Mở Hỏi đáp cùng AI; dùng phím mũi tên để di chuyển nút"
      aria-haspopup="dialog"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => { dragRef.current = null }}
      onKeyDown={onButtonKeyDown}
      onClick={() => {
        if (suppressClickRef.current) { suppressClickRef.current = false; return }
        setOpen(true)
      }}
    >
      <span aria-hidden="true" className="ai-tutor-launcher-icon">✦</span>
      <span>Hỏi đáp cùng AI</span>
    </button>

    <dialog ref={dialogRef} className="ai-tutor-dialog" aria-label="Hỏi đáp cùng AI" onClose={() => { setOpen(false); setHistoryOpen(false) }} onClick={(event) => { if (event.target === dialogRef.current) setOpen(false) }}>
      <div className="ai-tutor-panel">
        {historyOpen && <button type="button" className="ai-tutor-sidebar-scrim" aria-label="Đóng lịch sử chat" onClick={() => setHistoryOpen(false)} />}
        <aside className={`ai-tutor-sidebar${historyOpen ? ' is-open' : ''}`} aria-label="Lịch sử hội thoại">
          <div className="ai-tutor-sidebar-brand"><span aria-hidden="true">✦</span><strong>Hỏi đáp cùng AI</strong><button type="button" className="ai-tutor-sidebar-dismiss" aria-label="Đóng lịch sử" onClick={() => setHistoryOpen(false)}>×</button></div>
          <button type="button" className="ai-tutor-new-chat" disabled={busy} onClick={newConversation}><span aria-hidden="true">＋</span> Đoạn chat mới</button>
          <div className="ai-tutor-lesson-card"><span>Đang học</span><strong>{lessonTitle}</strong><p>{sectionTitle}</p></div>
          <div className="ai-tutor-history-heading"><h2>Lịch sử chat</h2><span>{conversations.length}</span></div>
          <div className="ai-tutor-history-list">
            {historyLoading && conversations.length === 0 && <p className="ai-tutor-history-empty">Đang tải lịch sử...</p>}
            {!historyLoading && conversations.length === 0 && <p className="ai-tutor-history-empty">Các đoạn chat đã lưu sẽ xuất hiện ở đây.</p>}
            {conversations.map((conversation) => <div key={conversation.id} className={`ai-tutor-history-item${activeConversation?.id === conversation.id ? ' is-active' : ''}`}>
              <button type="button" className="ai-tutor-history-open" disabled={busy || historyLoading} onClick={() => void openConversation(conversation)} aria-current={activeConversation?.id === conversation.id ? 'true' : undefined}>
                <span className="ai-tutor-history-title">{conversation.title}</span><small>{conversation.lessonKey === lessonKey ? lessonTitle : lessonLabel(conversation.lessonKey)} · {formatConversationDate(conversation.updatedAt)}</small>
              </button>
              <button type="button" className="ai-tutor-history-delete" disabled={busy || historyLoading} aria-label={`Xóa đoạn chat: ${conversation.title}`} title="Xóa đoạn chat" onClick={() => void deleteConversation(conversation)}>×</button>
            </div>)}
          </div>
          <p className="ai-tutor-sidebar-note">Hội thoại được lưu riêng theo tài khoản của bạn.</p>
        </aside>
        <div className="ai-tutor-main">
          <header className="ai-tutor-header">
            <button type="button" className="ai-tutor-history-toggle" aria-label="Mở lịch sử chat" onClick={() => setHistoryOpen(true)}>☰</button>
            <div className="ai-tutor-brand"><span aria-hidden="true">✦</span><div><strong>Hỏi đáp cùng AI</strong><small>{activeConversation ? activeConversation.title : 'Trợ lý học tập cho bài học này'}</small></div></div>
            <button type="button" className="ai-tutor-close" aria-label="Đóng gia sư AI" onClick={() => setOpen(false)}>×</button>
          </header>
          <div className="ai-tutor-context"><span>Đang học</span><b>{activeConversation ? lessonLabel(activeConversation.lessonKey) : lessonTitle} · {activeConversation ? 'Đoạn chat đã lưu' : sectionTitle}</b></div>
          <div ref={listRef} className="ai-tutor-messages" role="log" aria-live="polite" aria-relevant="additions text">
            {messages.length === 0 && <div className="ai-tutor-welcome"><span aria-hidden="true">✦</span><h2>Em muốn hiểu rõ phần nào?</h2><p>Hỏi về công thức, hình khối hoặc một ví dụ trong bài. AI sẽ giải thích theo từng bước dễ theo dõi.</p><div className="ai-tutor-suggestions">{SUGGESTIONS.map((suggestion) => <button key={suggestion} type="button" disabled={busy || historyLoading} onClick={() => void send(suggestion)}>{suggestion}<span aria-hidden="true">↗</span></button>)}</div></div>}
            {messages.map((message, index) => <div key={index} className={`ai-tutor-message is-${message.role}`}><span className="ai-tutor-avatar" aria-hidden="true">{message.role === 'assistant' ? '✦' : 'Em'}</span><div className="ai-tutor-message-content">{message.content || (busy && index === messages.length - 1 ? <span className="ai-tutor-thinking">{status || 'Đang suy nghĩ...'}</span> : null)}</div></div>)}
            {error && <p className="ai-tutor-error" role="alert">{error}</p>}
          </div>
          <form className="ai-tutor-composer" onSubmit={(event) => { event.preventDefault(); void send() }}>
            <label htmlFor="ai-tutor-question" className="sr-only">Câu hỏi cho AI</label>
            <textarea ref={inputRef} id="ai-tutor-question" rows={2} maxLength={1000} value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send() } }} placeholder="Đặt câu hỏi về bài học này..." />
            <div className="ai-tutor-composer-actions"><small>AI có thể nhầm lẫn. Em hãy kiểm tra lại với bài học.</small>{busy ? <button type="button" onClick={() => abortRef.current?.abort()}>Dừng</button> : <button type="submit" disabled={!question.trim() || historyLoading}>Gửi ↑</button>}</div>
          </form>
        </div>
      </div>
    </dialog>
  </>
}

function clampPosition(position: Position): Position {
  const width = 155
  const height = 40
  return {
    x: Math.min(Math.max(8, position.x), Math.max(8, window.innerWidth - width - 8)),
    y: Math.min(Math.max(8, position.y), Math.max(8, window.innerHeight - height - 8)),
  }
}

const LESSON_LABELS: Record<CoreLessonKey, string> = {
  cube: 'Hình lập phương',
  rectangular_prism: 'Hộp chữ nhật',
  triangular_prism: 'Lăng trụ tam giác',
  quadrilateral_prism: 'Lăng trụ tứ giác',
  triangular_pyramid: 'Chóp tam giác',
  square_pyramid: 'Chóp tứ giác',
  cylinder: 'Hình trụ',
  cone: 'Hình nón',
  sphere: 'Hình cầu',
}

function lessonLabel(key: CoreLessonKey): string {
  return LESSON_LABELS[key] ?? 'Bài học'
}

function formatConversationDate(unixSeconds: number): string {
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit' }).format(unixSeconds * 1000)
}
