'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { LessonShapeGlyph } from '@/components/dashboard/LessonShapeGlyph'
import type { AssessmentQuestion, TeacherQuestionCategory, TeacherQuestionLevel } from '@/modules/assessment/domain/question'
import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'
import { ExamQuestionReview } from './ExamQuestionReview'

type ClassroomSummary = { id: string; name: string; gradeLevel: number; status: string; activeStudentCount: number }
type ExamStatus = 'scheduled' | 'open' | 'closed' | 'results_published' | 'cancelled' | 'archived'
type ExamRow = {
  id: string
  title: string
  instructions: string | null
  shapeKey: CoreLessonKey
  shapeKeys: CoreLessonKey[]
  questionCount: number
  openAt: number
  closeAt: number
  durationSeconds: number
  resultDetailLevel: 'score_only' | 'full_review'
  status: ExamStatus
  participantCount: number
  submissionCount: number
  averageScore10: number | null
}
type ExamRosterRow = {
  studentId: string
  name: string
  username: string
  participantStatus: string
  session: { status: string; startedAt: number | null; deadlineAt: number | null } | null
  submission: { id: string; score: number; total: number; submissionReason: string; createdAt: number } | null
}
type ExamDetail = { exam: ExamRow; roster: ExamRosterRow[]; questions: AssessmentQuestion[]; serverNow: number }
type QuestionCatalogRow = { shapeKey: CoreLessonKey; total: number; byTaxonomy: Record<string, number> }
type PersonalQuestionRow = { id: string; shapeKey: CoreLessonKey; prompt: string }
type ExamPreview = { questions: AssessmentQuestion[]; previewToken: string; configKey: string }

const LESSONS: Array<{ key: CoreLessonKey; title: string; grade: number }> = [
  { key: 'rectangular_prism', title: 'Hình hộp chữ nhật', grade: 7 },
  { key: 'cube', title: 'Hình lập phương', grade: 7 },
  { key: 'triangular_prism', title: 'Lăng trụ đứng tam giác', grade: 7 },
  { key: 'quadrilateral_prism', title: 'Lăng trụ đứng tứ giác', grade: 7 },
  { key: 'triangular_pyramid', title: 'Hình chóp tam giác', grade: 8 },
  { key: 'square_pyramid', title: 'Hình chóp tứ giác đều', grade: 8 },
  { key: 'cylinder', title: 'Hình trụ', grade: 9 },
  { key: 'cone', title: 'Hình nón', grade: 9 },
  { key: 'sphere', title: 'Hình cầu', grade: 9 },
]

function toLocalInput(date: Date) {
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

function initialSchedule() {
  const open = new Date(Date.now() + 30 * 60_000)
  open.setSeconds(0, 0)
  const close = new Date(open.getTime() + 2 * 60 * 60_000)
  return { openAt: toLocalInput(open), closeAt: toLocalInput(close) }
}

function formatMoment(timestamp: number) {
  return new Intl.DateTimeFormat('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(timestamp * 1000))
}

function statusLabel(status: ExamStatus) {
  if (status === 'scheduled') return 'Sắp diễn ra'
  if (status === 'open') return 'Đang diễn ra'
  if (status === 'closed') return 'Chờ công bố kết quả'
  if (status === 'results_published') return 'Đã công bố'
  if (status === 'cancelled') return 'Đã hủy'
  return 'Đã lưu trữ'
}

function studentExamState(row: ExamRosterRow) {
  if (row.submission) return row.submission.submissionReason === 'timeout' ? 'Tự nộp khi hết giờ' : 'Đã nộp'
  if (row.session?.status === 'active') return 'Đang làm'
  if (row.session?.status === 'expired') return 'Hết giờ, không có bài làm'
  return 'Chưa bắt đầu'
}

export function ClassroomExamManagement({ classroom, initialCreateOpen = false }: { classroom: ClassroomSummary; initialCreateOpen?: boolean }) {
  const availableLessons = LESSONS.filter((lesson) => lesson.grade === classroom.gradeLevel)
  const schedule = useMemo(initialSchedule, [])
  const [exams, setExams] = useState<ExamRow[]>([])
  const [questionCatalog, setQuestionCatalog] = useState<QuestionCatalogRow[]>([])
  const [personalQuestions, setPersonalQuestions] = useState<PersonalQuestionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(initialCreateOpen)
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null)
  const [detail, setDetail] = useState<ExamDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [preview, setPreview] = useState<ExamPreview | null>(null)
  const [form, setForm] = useState({
    title: '',
    instructions: '',
    shapeKeys: [availableLessons[0]?.key ?? 'cube'] as CoreLessonKey[],
    questionCount: '10',
    personalQuestionIds: [] as string[],
    teacherLevel: 'all' as TeacherQuestionLevel | 'all',
    teacherCategory: 'all' as TeacherQuestionCategory | 'all',
    openAt: schedule.openAt,
    closeAt: schedule.closeAt,
    durationMinutes: '20',
    resultDetailLevel: 'full_review' as 'score_only' | 'full_review',
  })

  async function loadExams() {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/management/classrooms/${classroom.id}/exams`, { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tải được bài kiểm tra.')
      setExams(data.exams ?? [])
      setQuestionCatalog(data.questionCatalog ?? [])
      setPersonalQuestions(data.personalQuestions ?? [])
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa tải được bài kiểm tra.')
    } finally {
      setLoading(false)
    }
  }

  async function loadDetail(examId: string) {
    setSelectedExamId(examId)
    setDetailLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/management/classrooms/${classroom.id}/exams/${examId}`, { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tải được chi tiết bài kiểm tra.')
      setDetail(data as ExamDetail)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa tải được chi tiết bài kiểm tra.')
      setDetail(null)
    } finally {
      setDetailLoading(false)
    }
  }

  useEffect(() => { void loadExams() }, [classroom.id])

  const sharedCapacity = form.shapeKeys.reduce((total, shapeKey) => {
    const catalog = questionCatalog.find((item) => item.shapeKey === shapeKey)
    if (!catalog) return total
    if (form.teacherLevel === 'all' && form.teacherCategory === 'all') return total + catalog.total
    return total + Object.entries(catalog.byTaxonomy ?? {}).reduce((sum, [key, count]) => {
      const [level, category] = key.split(':')
      return sum + ((form.teacherLevel === 'all' || level === form.teacherLevel)
        && (form.teacherCategory === 'all' || category === form.teacherCategory) ? count : 0)
    }, 0)
  }, 0)
  const selectedPersonalCount = form.personalQuestionIds.filter((id) => personalQuestions.some((item) => item.id === id && form.shapeKeys.includes(item.shapeKey))).length
  const selectedCapacity = sharedCapacity + selectedPersonalCount
  function toggleShape(shapeKey: CoreLessonKey) {
    setForm((current) => {
      const selected = current.shapeKeys.includes(shapeKey)
      if (selected && current.shapeKeys.length === 1) return current
      return {
        ...current,
        shapeKeys: selected
          ? current.shapeKeys.filter((item) => item !== shapeKey)
          : [...current.shapeKeys, shapeKey],
        personalQuestionIds: selected
          ? current.personalQuestionIds.filter((id) => !personalQuestions.some((item) => item.id === id && item.shapeKey === shapeKey))
          : current.personalQuestionIds,
      }
    })
  }

  function examPayload() {
    return {
      title: form.title,
      instructions: form.instructions || null,
      shapeKeys: form.shapeKeys,
      questionCount: Number(form.questionCount),
      personalQuestionIds: form.personalQuestionIds,
      teacherLevel: form.teacherLevel === 'all' ? undefined : form.teacherLevel,
      teacherCategory: form.teacherCategory === 'all' ? undefined : form.teacherCategory,
      openAt: Math.floor(new Date(form.openAt).getTime() / 1000),
      closeAt: Math.floor(new Date(form.closeAt).getTime() / 1000),
      durationMinutes: Number(form.durationMinutes),
      resultDetailLevel: form.resultDetailLevel,
    }
  }

  const configKey = JSON.stringify(examPayload())
  const validPreview = preview?.configKey === configKey ? preview : null

  async function createExam(event?: FormEvent<HTMLFormElement>, forcePreview = false) {
    event?.preventDefault()
    const currentPreview = forcePreview ? null : validPreview
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const payload = examPayload()
      const { openAt, closeAt } = payload
      if (!Number.isFinite(openAt) || !Number.isFinite(closeAt) || closeAt <= openAt) throw new Error('Thời gian kết thúc phải sau thời gian mở bài.')
      const { questionCount, durationMinutes } = payload
      if (!Number.isInteger(questionCount) || questionCount < 5 || questionCount > 40) throw new Error('Số câu hỏi phải là số nguyên từ 5 đến 40.')
      if (questionCount < selectedPersonalCount) throw new Error('Số câu hỏi phải bằng hoặc lớn hơn số câu riêng đã chọn.')
      if (questionCatalog.length > 0 && questionCount > selectedCapacity) throw new Error(`Loại và dạng đã chọn hiện có tối đa ${selectedCapacity} câu.`)
      if (!Number.isInteger(durationMinutes) || durationMinutes < 5 || durationMinutes > 180) throw new Error('Thời gian làm bài phải từ 5 đến 180 phút.')
      const response = await fetch(`/api/management/classrooms/${classroom.id}/exams${currentPreview ? '' : '/preview'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, ...(currentPreview ? { previewToken: currentPreview.previewToken } : {}) }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        if (currentPreview && response.status === 409) setPreview(null)
        throw new Error(data.error ?? (currentPreview ? 'Chưa tạo được bài kiểm tra.' : 'Chưa xem trước được đề.'))
      }
      if (!currentPreview) {
        setPreview({ questions: data.questions, previewToken: data.previewToken, configKey })
        return
      }
      setNotice(`Đã lên lịch “${form.title}” cho lớp ${classroom.name}.`)
      setCreateOpen(false)
      setPreview(null)
      setForm((current) => ({ ...current, title: '', instructions: '' }))
      await loadExams()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa tạo được bài kiểm tra.')
    } finally {
      setBusy(false)
    }
  }

  async function publishResults(examId: string) {
    setBusy(true)
    setError(null)
    try {
      const response = await fetch(`/api/management/classrooms/${classroom.id}/exams/${examId}/publish-results`, { method: 'POST' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa công bố được kết quả.')
      setNotice('Đã công bố kết quả cho học sinh trong lớp.')
      await Promise.all([loadExams(), loadDetail(examId)])
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa công bố được kết quả.')
    } finally {
      setBusy(false)
    }
  }

  if (selectedExamId) {
    const selected = detail?.exam ?? exams.find((exam) => exam.id === selectedExamId) ?? null
    return <section className="management-exam-detail">
      <header><button type="button" onClick={() => { setSelectedExamId(null); setDetail(null) }}>← Danh sách bài kiểm tra</button>{selected && <div><span>{statusLabel(selected.status)}</span><h2>{selected.title}</h2><p>{selected.questionCount} câu · {Math.round(selected.durationSeconds / 60)} phút</p><p>{formatMoment(selected.openAt)} → {formatMoment(selected.closeAt)}</p></div>}{selected?.status === 'closed' && <button type="button" className="is-publish" disabled={busy} onClick={() => void publishResults(selected.id)}>{busy ? 'Đang công bố...' : 'Công bố kết quả'}</button>}</header>
      {error && <p className="management-inline-error" role="alert">{error}</p>}
      {detailLoading ? <div className="management-list-skeleton"><i /><i /><i /></div> : detail && <>
        <details className="management-exam-review"><summary>Xem đề đã giao ({detail.questions.length} câu)</summary><p>Đề này được giữ nguyên cho cả lớp. Đáp án và lời giải chỉ hiển thị trong trang quản lý.</p><ExamQuestionReview questions={detail.questions} /></details>
        <div className="management-exam-metrics"><div><span>Danh sách thi</span><strong>{detail.roster.length}</strong><small>học sinh khi chốt danh sách</small></div><div><span>Đã nộp</span><strong>{detail.roster.filter((row) => row.submission).length}</strong><small>{detail.roster.length > 0 ? `${Math.round(detail.roster.filter((row) => row.submission).length / detail.roster.length * 100)}% hoàn thành` : 'chưa có học sinh'}</small></div><div><span>Điểm trung bình</span><strong>{detail.roster.some((row) => row.submission) ? `${(detail.roster.filter((row) => row.submission).reduce((sum, row) => sum + (row.submission!.score * 10 / row.submission!.total), 0) / detail.roster.filter((row) => row.submission).length).toFixed(1)}/10` : '—'}</strong><small>trước khi công bố</small></div></div>
        <div className="management-exam-roster"><header><span>Học sinh</span><span>Trạng thái</span><span>Thời điểm</span><span>Kết quả</span></header>{detail.roster.map((row) => <article key={row.studentId}><div data-label="Học sinh"><strong>{row.name}</strong><small>@{row.username}</small></div><div data-label="Trạng thái"><b>{studentExamState(row)}</b></div><div data-label="Thời điểm"><span>{row.submission ? formatMoment(row.submission.createdAt) : row.session?.startedAt ? `Bắt đầu ${formatMoment(row.session.startedAt)}` : '—'}</span></div><div data-label="Kết quả"><strong>{row.submission ? `${row.submission.score}/${row.submission.total}` : '—'}</strong></div></article>)}{detail.roster.length === 0 && <p>Danh sách thi sẽ được chốt khi bài kiểm tra mở.</p>}</div>
      </>}
    </section>
  }

  return <section className={`management-exams-panel${createOpen ? ' is-composing' : ''}`}>
    <header>
      <div><span>{classroom.name} · Khối {classroom.gradeLevel}</span><h2>{createOpen ? 'Tạo bài kiểm tra' : 'Bài kiểm tra'}</h2><p>{createOpen ? 'Chọn câu hỏi, đặt lịch rồi xem lại đề trước khi giao.' : 'Theo dõi bài đã giao và tạo đề mới cho lớp.'}</p></div>
      <button type="button" className={createOpen ? 'is-close' : undefined} disabled={classroom.status !== 'active'} onClick={() => { setCreateOpen((open) => !open); setPreview(null) }}>{createOpen ? 'Đóng' : 'Tạo bài kiểm tra'}</button>
    </header>
    {createOpen && <form className="exam-composer" onSubmit={(event) => void createExam(event)}>
      <div className="exam-composer-layout">
        <section className="exam-composer-main" aria-labelledby="exam-content-heading">
          <div className="exam-composer-section-heading"><span>01</span><div><h3 id="exam-content-heading">Nội dung đề</h3><p>Chọn phần kiến thức và nhóm câu hỏi muốn kiểm tra.</p></div></div>
          <label className="exam-composer-field"><span>Tên bài kiểm tra</span><input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} placeholder={`Ví dụ: Kiểm tra ${availableLessons[0]?.title ?? 'hình học'}`} minLength={3} maxLength={160} required /></label>
          <fieldset className="exam-composer-topics"><legend>Nội dung</legend><div>{availableLessons.map((lesson) => {
            const capacity = questionCatalog.find((item) => item.shapeKey === lesson.key)?.total
            return <label key={lesson.key}><input type="checkbox" checked={form.shapeKeys.includes(lesson.key)} onChange={() => toggleShape(lesson.key)} /><span><b>{lesson.title}</b><small>{capacity === undefined ? 'Đang tải' : `${capacity} câu`}</small></span></label>
          })}</div></fieldset>
          <div className="exam-composer-row">
            <label className="exam-composer-field"><span>Loại câu</span><select value={form.teacherLevel} onChange={(event) => setForm((current) => ({ ...current, teacherLevel: event.target.value as TeacherQuestionLevel | 'all' }))}><option value="all">Tất cả loại</option><option value="nhận biết">Nhận biết</option><option value="thông hiểu">Thông hiểu</option><option value="vận dụng">Vận dụng</option></select></label>
            <label className="exam-composer-field"><span>Dạng câu</span><select value={form.teacherCategory} onChange={(event) => setForm((current) => ({ ...current, teacherCategory: event.target.value as TeacherQuestionCategory | 'all' }))}><option value="all">Tất cả dạng</option><option value="elements">Yếu tố cơ bản</option><option value="surface_area">Diện tích</option><option value="volume">Thể tích</option></select></label>
          </div>
          <div className="exam-composer-count"><label className="exam-composer-field"><span>Số câu hỏi</span><input type="number" inputMode="numeric" min={5} max={Math.min(40, selectedCapacity || 40)} step={1} value={form.questionCount} onChange={(event) => setForm((current) => ({ ...current, questionCount: event.target.value }))} required /></label><p>{questionCatalog.length === 0 ? 'Đang tải kho câu hỏi' : `${selectedCapacity} câu phù hợp với lựa chọn`}</p></div>
          {personalQuestions.some((item) => form.shapeKeys.includes(item.shapeKey)) && <fieldset className="exam-composer-topics"><legend>Chọn câu riêng của giáo viên ({selectedPersonalCount})</legend><p>Câu được chọn sẽ đi cùng các câu kho chung. Bản xem trước được giữ nguyên khi giao đề.</p><div>{personalQuestions.filter((item) => form.shapeKeys.includes(item.shapeKey)).map((item) => <label key={item.id}><input type="checkbox" checked={form.personalQuestionIds.includes(item.id)} onChange={() => setForm((current) => ({ ...current, personalQuestionIds: current.personalQuestionIds.includes(item.id) ? current.personalQuestionIds.filter((id) => id !== item.id) : [...current.personalQuestionIds, item.id] }))} /><span><b>{item.prompt}</b><small>{LESSONS.find((lesson) => lesson.key === item.shapeKey)?.title}</small></span></label>)}</div></fieldset>}
        </section>
        <aside className="exam-composer-side" aria-labelledby="exam-schedule-heading">
          <div className="exam-composer-section-heading"><span>02</span><div><h3 id="exam-schedule-heading">Lịch làm bài</h3><p>Giờ mở, giờ đóng và thời lượng mỗi lượt.</p></div></div>
          <div className="exam-composer-dates">
            <label className="exam-composer-field"><span>Mở bài</span><input type="datetime-local" value={form.openAt} onChange={(event) => setForm((current) => ({ ...current, openAt: event.target.value }))} required /></label>
            <label className="exam-composer-field"><span>Kết thúc</span><input type="datetime-local" value={form.closeAt} onChange={(event) => setForm((current) => ({ ...current, closeAt: event.target.value }))} required /></label>
          </div>
          <label className="exam-composer-field exam-composer-duration"><span>Thời gian làm bài</span><div><input type="number" inputMode="numeric" min={5} max={180} step={1} value={form.durationMinutes} onChange={(event) => setForm((current) => ({ ...current, durationMinutes: event.target.value }))} required /><span>phút</span></div></label>
          <div className="exam-composer-side-divider" />
          <label className="exam-composer-field"><span>Kết quả học sinh được xem</span><select value={form.resultDetailLevel} onChange={(event) => setForm((current) => ({ ...current, resultDetailLevel: event.target.value as 'score_only' | 'full_review' }))}><option value="full_review">Điểm, đáp án và lời giải</option><option value="score_only">Chỉ điểm số</option></select></label>
          <details className="exam-composer-optional"><summary>Hướng dẫn cho học sinh <span>Không bắt buộc</span></summary><textarea aria-label="Hướng dẫn cho học sinh" value={form.instructions} onChange={(event) => setForm((current) => ({ ...current, instructions: event.target.value }))} placeholder="Ví dụ: Đọc kỹ câu hỏi trước khi trả lời." maxLength={1000} /></details>
        </aside>
      </div>
      {validPreview && <div className="management-exam-preview"><header><div><strong>Đề xem trước · {validPreview.questions.length} câu</strong><p>Đây chính là bộ đề sẽ giao cho cả lớp khi anh/chị xác nhận.</p></div><button type="button" disabled={busy} onClick={() => void createExam(undefined, true)}>Đổi bộ câu hỏi</button></header><ExamQuestionReview questions={validPreview.questions} /></div>}
      <footer><p>{validPreview ? 'Đề sẽ được giữ nguyên khi lên lịch.' : 'Xem đề trước khi giao cho học sinh.'}</p><div><button type="button" onClick={() => { setCreateOpen(false); setPreview(null) }} disabled={busy}>Hủy</button><button type="submit" disabled={busy || form.title.trim().length < 3 || form.shapeKeys.length === 0 || (questionCatalog.length > 0 && selectedCapacity < Number(form.questionCount))}>{busy ? (validPreview ? 'Đang lên lịch...' : 'Đang chọn đề...') : validPreview ? 'Xác nhận và lên lịch' : 'Xem trước đề'}</button></div></footer>
    </form>}
    {notice && <p className="management-inline-notice" role="status">{notice}</p>}
    {error && <p className="management-inline-error" role="alert">{error}</p>}
    {!createOpen && (loading ? <div className="management-list-skeleton"><i /><i /><i /></div> : <div className="management-exam-list">
      <header><span>Bài kiểm tra</span><span>Thời gian</span><span>Tiến độ</span><span>Kết quả</span><span /></header>
      {exams.map((exam) => {
        const shapeKeys = exam.shapeKeys?.length ? exam.shapeKeys : [exam.shapeKey]
        const contentLabel = shapeKeys.map((shapeKey) => LESSONS.find((lesson) => lesson.key === shapeKey)?.title ?? shapeKey).join(', ')
        return <article key={exam.id}><div data-label="Bài kiểm tra"><div className="management-exam-glyph"><LessonShapeGlyph lessonKey={exam.shapeKey} /></div><span><strong>{exam.title}</strong><small>{contentLabel}</small><small>{exam.questionCount} câu</small><em data-status={exam.status}>{statusLabel(exam.status)}</em></span></div><div data-label="Thời gian"><strong>{Math.round(exam.durationSeconds / 60)} phút</strong><small>{formatMoment(exam.openAt)}</small><small>đến {formatMoment(exam.closeAt)}</small></div><div data-label="Tiến độ"><strong>{exam.submissionCount}/{exam.participantCount || classroom.activeStudentCount}</strong><small>học sinh đã nộp</small></div><div data-label="Kết quả"><strong>{exam.averageScore10 === null ? '—' : `${exam.averageScore10}/10`}</strong><small>điểm trung bình</small></div><button type="button" onClick={() => void loadDetail(exam.id)}>Xem chi tiết →</button></article>
      })}
      {exams.length === 0 && <div className="management-empty-state"><strong>Chưa có bài kiểm tra nào</strong><p>Tạo bài đầu tiên từ ngân hàng câu hỏi đã duyệt của Khối {classroom.gradeLevel}.</p></div>}
    </div>)}
  </section>
}
