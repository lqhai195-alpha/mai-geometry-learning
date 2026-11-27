'use client'

import { useEffect, useState } from 'react'
import type { LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import { MathPrompt, MathSpan } from './MathPrompt'
import { QuestionAssetFigure } from '@/components/assessment/QuestionAssetFigure'
import { teacherSourceCategoryLabel, TEACHER_LEVEL_LABELS } from '@/modules/assessment/domain/teacherDocxTaxonomy'
import { QuestionEditorialWorkspace, type EditorialSource } from './QuestionEditorialWorkspace'

type Exercise = {
  id: string
  shapeKey: string
  gradeLevel?: number
  topic: string
  skillCode?: string
  subtopicCode?: string
  practiceTopicCode?: string
  cognitiveLevel?: string
  visualType?: string
  questionType: string
  difficulty?: string
  prompt: string
  options?: string[] | any[]
  answer: string
  explanation?: string
  hint?: string
  assetSpec?: Record<string, unknown> | null
  canonicalKey?: string
  sourceKind?: string
  sourceFile?: string
  sourcePage?: number
  sourceItemNo?: string
  status?: string
  source: 'exercise_bank' | 'teacher_exercises' | 'teacher_docx'
  sourceLevel?: string
  sourceCategory?: string
  sourceForm?: string | null
  sourceCategoryRaw?: string | null
  classificationLine?: string
  reviewIssues?: string[]
  manualReviewNote?: string | null
  sourceMediaCount?: number
  sourceMedia?: Array<{ mimeType: string; url: string | null }>
  isAiGenerated?: boolean
  createdAt?: number
  editorialRevision?: number
  updatedAt?: number
}

type ExercisesData = {
  exerciseBank: Exercise[]
  teacherExercises: Exercise[]
  teacherDocx?: Exercise[]
  reviewSummary?: { total: number; published: number; needsReview: number }
  pagination?: { page: number; pageSize: number; total: number }
  taxonomy?: Array<{ shapeKey: string; level: string; category: string; form: string; count: number }>
}

const SHAPE_LABELS: Record<string, string> = {
  cube: 'Hình lập phương',
  rectangular_prism: 'Hình hộp chữ nhật',
  triangular_prism: 'Lăng trụ đứng tam giác',
  quadrilateral_prism: 'Lăng trụ đứng tứ giác',
  triangular_pyramid: 'Chóp tam giác đều',
  square_pyramid: 'Chóp tứ giác đều',
  cylinder: 'Hình trụ',
  cone: 'Hình nón',
  sphere: 'Hình cầu',
}

const LEVEL_ORDER = ['nhận biết', 'thông hiểu', 'vận dụng']
const REVIEW_ISSUE_LABELS: Record<string, string> = {
  source_media_requires_imagegen_and_visual_review: 'Có hình hoặc công thức nhúng: cần dựng lại và soát hình',
  options_incomplete_or_unreadable: 'Phương án đọc từ Word chưa đủ',
  empty_or_unreadable_option: 'Có phương án trống hoặc không đọc được',
  duplicate_option_text: 'Có phương án trùng nhau trong văn bản trích xuất',
  answer_missing_or_unreadable: 'Chưa đọc chắc đáp án',
  prompt_incomplete_or_unreadable: 'Đề bài có thể thiếu nội dung',
  taxonomy_needs_review: 'Cần soát phân loại',
}

export function ExercisesViewer({ user, embedded = false }: { user: LearningUser | null; embedded?: boolean }) {
  const [data, setData] = useState<ExercisesData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'bank' | 'teacher' | 'docx' | 'archived'>('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [shapeFilter, setShapeFilter] = useState('all')
  const [sourceLevelFilter, setSourceLevelFilter] = useState('all')
  const [sourceFormFilter, setSourceFormFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [editor, setEditor] = useState<{ source: EditorialSource | null; mode: 'edit-shared' | 'edit-personal' | 'copy-personal' | 'suggest-shared' } | null>(null)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    if (!user || (user.role !== 'teacher' && user.role !== 'admin')) {
      setError('Chỉ Teacher/Admin mới xem được kho bài tập.')
      setLoading(false)
      return
    }

    const controller = new AbortController()
    let active = true
    const params = new URLSearchParams({
      filter, page: String(page), pageSize: filter === 'docx' ? '24' : '60', shape: shapeFilter,
      sourceLevel: sourceLevelFilter, sourceForm: sourceFormFilter,
    })
    if (search.trim()) params.set('q', search.trim())
    const timer = window.setTimeout(() => fetch(`/api/exercises/all?${params.toString()}`, { cache: 'no-store', signal: controller.signal })
      .then((res) => res.ok ? res.json() : Promise.reject(new Error(res.statusText)))
      .then((data) => {
        if (!active) return
        setData(data)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        if (err instanceof DOMException && err.name === 'AbortError') return
        setError(err instanceof Error ? err.message : 'Không thể tải bài tập')
        setData(null)
      })
      .finally(() => { if (active) setLoading(false) }), 220)
    return () => { active = false; window.clearTimeout(timer); controller.abort() }
  }, [user, filter, page, shapeFilter, sourceLevelFilter, sourceFormFilter, search, refresh])

  const filteredData = data
  const availableLevels = LEVEL_ORDER.filter((level) => data?.taxonomy?.some((item) =>
    item.shapeKey === shapeFilter && item.level === level))
  const availableForms = [...new Set(data?.taxonomy?.filter((item) =>
    item.shapeKey === shapeFilter && item.level === sourceLevelFilter).map((item) => item.form) ?? [])]
  const totalPages = Math.max(1, Math.ceil((data?.pagination?.total ?? 0) / (data?.pagination?.pageSize ?? 60)))
  function changeFilter(action: () => void) { setPage(1); setLoading(true); action() }
  function clearFilters() {
    setSearch('')
    setShapeFilter('all')
    setSourceLevelFilter('all')
    setSourceFormFilter('all')
    setPage(1)
    setLoading(true)
  }

  async function changeQuestionStatus(exercise: Exercise) {
    if (exercise.source !== 'exercise_bank' && exercise.source !== 'teacher_exercises') return
    const action = exercise.status === 'archived' ? 'restore' : 'archive'
    const confirmed = window.confirm(action === 'archive'
      ? 'Ngừng dùng câu hỏi này? Các bài đã bắt đầu vẫn giữ nguyên bản cũ.'
      : 'Khôi phục câu hỏi này cho các lượt làm mới?')
    if (!confirmed) return
    setDeletingId(exercise.id)
    setError(null)
    try {
      const response = await fetch(`/api/question-editorial/catalog/${encodeURIComponent(exercise.id)}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope: exercise.source === 'exercise_bank' ? 'shared' : 'personal', action }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(payload.error ?? 'Không thể đổi trạng thái câu hỏi.')
      setLoading(true)
      setRefresh((value) => value + 1)
      setExpandedId((current) => current === exercise.id ? null : current)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể xoá câu hỏi.')
    } finally {
      setDeletingId(null)
    }
  }

  function openEditor(exercise: Exercise, mode: 'edit-shared' | 'edit-personal' | 'copy-personal' | 'suggest-shared') {
    setEditor({ source: exercise as EditorialSource, mode })
  }

  const Container = embedded ? 'section' : 'main'

  if (!user) {
    return (
      <Container id={embedded ? undefined : 'main-content'} className="exercise-library-state"><b>Cần đăng nhập</b><p>Vui lòng đăng nhập để xem kho bài tập.</p></Container>
    )
  }

  if (user.role !== 'teacher' && user.role !== 'admin') {
    return (
      <Container id={embedded ? undefined : 'main-content'} className="exercise-library-state"><b>Không có quyền truy cập</b><p>Chỉ giáo viên và quản trị viên mới xem được kho bài tập.</p></Container>
    )
  }

  return (
    <Container id={embedded ? undefined : 'main-content'} className={`exercise-library-shell${embedded ? ' is-embedded' : ''}`}>
      <header className="exercise-library-heading">
        <div><span>Thư viện nội dung</span><h1>Kho bài tập</h1></div>
        <p>
          {user.role === 'admin' ? 'Quản lý tất cả bài tập hệ thống' : 'Xem bài tập cá nhân và kho hệ thống'}
        </p>
      </header>

      <QuestionEditorialWorkspace
        role={user.role}
        source={editor?.source ?? null}
        mode={editor?.mode ?? null}
        onClose={() => setEditor(null)}
        onChange={() => { setLoading(true); setRefresh((value) => value + 1) }}
      />

      <nav className={`exercise-library-filters${user.role === 'teacher' ? ' is-teacher' : ''}`} aria-label="Lọc kho bài tập">
          {[
            { value: 'all' as const, label: 'Đang dùng' },
            { value: 'bank' as const, label: 'Kho hệ thống' },
            { value: 'docx' as const, label: 'Đề Word' },
            { value: 'archived' as const, label: 'Ngừng dùng' },
            ...(user.role === 'teacher'
              ? [{ value: 'teacher' as const, label: 'Bài tập cá nhân' }]
              : []),
          ].map((option) => (
            <button
              key={option.value}
              onClick={() => changeFilter(() => {
                setFilter(option.value)
                if (option.value === 'teacher') {
                  setSourceLevelFilter('all')
                  setSourceFormFilter('all')
                }
              })}
              className={filter === option.value ? 'is-active' : ''}
              aria-pressed={filter === option.value}
            >
              {option.label}
            </button>
          ))}
      </nav>

      <section className={`exercise-library-refine${filter === 'teacher' ? ' is-personal' : ''}`} aria-label="Bộ lọc chi tiết">
        <label><span>Hình khối</span><select value={shapeFilter} onChange={(event) => changeFilter(() => {
          setShapeFilter(event.target.value)
          setSourceLevelFilter('all')
          setSourceFormFilter('all')
        })}><option value="all">Tất cả hình khối</option>{Object.entries(SHAPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        {filter !== 'teacher' && <>
          <label><span>Loại</span><select value={sourceLevelFilter} disabled={shapeFilter === 'all'} onChange={(event) => changeFilter(() => {
            setSourceLevelFilter(event.target.value)
            setSourceFormFilter('all')
          })}><option value="all">{shapeFilter === 'all' ? 'Chọn hình khối trước' : 'Tất cả loại'}</option>{availableLevels.map((level) => <option key={level} value={level}>{TEACHER_LEVEL_LABELS[level]}</option>)}</select></label>
          <label><span>Dạng</span><select value={sourceFormFilter} disabled={sourceLevelFilter === 'all'} onChange={(event) => changeFilter(() => setSourceFormFilter(event.target.value))}><option value="all">{sourceLevelFilter === 'all' ? 'Chọn loại trước' : 'Tất cả dạng'}</option>{availableForms.map((form) => <option key={form} value={form}>{form}</option>)}</select></label>
        </>}
        <label><span>Tìm câu hỏi</span><input value={search} onChange={(event) => changeFilter(() => setSearch(event.target.value))} placeholder="Nhập nội dung câu hỏi..." /></label>
        {(search || shapeFilter !== 'all' || sourceLevelFilter !== 'all' || sourceFormFilter !== 'all') && <button type="button" className="exercise-library-clear-filters" onClick={clearFilters}>Xóa bộ lọc</button>}
      </section>

      <div className="exercise-library-content">
        {error && (
          <div className="exercise-library-error" role="alert">{error}</div>
        )}

        {loading && (
          <div className="exercise-library-loading"><span aria-hidden="true" /><p>Đang tải bài tập...</p></div>
        )}

        {filteredData && !loading && (
          <div className="exercise-library-groups">
            {(filter === 'all' || filter === 'bank' || filter === 'archived') && filteredData.exerciseBank.length > 0 && (
              <section>
                <h2>Kho hệ thống <span>{filteredData.pagination?.total ?? filteredData.exerciseBank.length}</span></h2>
                <div className="exercise-library-list">
                  {filteredData.exerciseBank.map((exercise) => (
                    <ExerciseCard
                      key={exercise.id}
                      exercise={exercise}
                      expanded={expandedId === exercise.id}
                      onToggle={() =>
                        setExpandedId(expandedId === exercise.id ? null : exercise.id)
                      }
                      role={user.role as 'admin' | 'teacher'}
                      deleting={deletingId === exercise.id}
                      onStatusChange={() => void changeQuestionStatus(exercise)}
                      onEdit={(mode) => openEditor(exercise, mode)}
                    />
                  ))}
                </div>
              </section>
            )}

            {(filter === 'all' || filter === 'teacher' || filter === 'archived') && filteredData.teacherExercises.length > 0 && (
              <section>
                <h2>Bài tập cá nhân <span>{filteredData.teacherExercises.length}</span></h2>
                <div className="exercise-library-list">
                  {filteredData.teacherExercises.map((exercise) => (
                    <ExerciseCard
                      key={exercise.id}
                      exercise={exercise}
                      expanded={expandedId === exercise.id}
                      onToggle={() =>
                        setExpandedId(expandedId === exercise.id ? null : exercise.id)
                      }
                      role={user.role as 'admin' | 'teacher'}
                      deleting={deletingId === exercise.id}
                      onStatusChange={() => void changeQuestionStatus(exercise)}
                      onEdit={(mode) => openEditor(exercise, mode)}
                    />
                  ))}
                </div>
              </section>
            )}

            {filter === 'docx' && <section>
              <h2>Đề Word <span>{filteredData.pagination?.total ?? filteredData.teacherDocx?.length}</span></h2>
              {filteredData.reviewSummary && <div className="exercise-library-review-summary" aria-label="Tình trạng đề Word"><span><strong>{filteredData.reviewSummary.total}</strong> câu từ 9 bộ đề</span><span><strong>{filteredData.reviewSummary.published}</strong> đã phát hành</span>{filteredData.reviewSummary.needsReview > 0 && <span><strong>{filteredData.reviewSummary.needsReview}</strong> cần hoàn thiện dữ liệu</span>}</div>}
              {Boolean(filteredData.reviewSummary?.needsReview) && <p className="exercise-library-review-note">Câu thiếu hình, công thức hoặc phương án chỉ vào bài luyện sau khi phục hồi đầy đủ.</p>}
              <div className="exercise-library-list">{filteredData.teacherDocx?.map((exercise) => <ExerciseCard key={exercise.id} exercise={exercise} expanded={expandedId === exercise.id} onToggle={() => setExpandedId(expandedId === exercise.id ? null : exercise.id)} role={user.role as 'admin' | 'teacher'} deleting={false} onStatusChange={() => undefined} onEdit={() => undefined} />)}</div>
            </section>}

            {!filteredData.exerciseBank.length && !filteredData.teacherExercises.length && !filteredData.teacherDocx?.length && (
              <div className="exercise-library-empty"><b>Kho bài tập đang trống</b><p>Chưa có nội dung phù hợp với bộ lọc này.</p></div>
            )}
            {filter !== 'teacher' && (data?.pagination?.total ?? 0) > 0 && <nav className="exercise-library-pagination" aria-label="Phân trang kho bài tập"><span>Trang {page}/{totalPages} · {data?.pagination?.total.toLocaleString('vi-VN')} câu</span><div><button type="button" disabled={page <= 1} onClick={() => { setLoading(true); setPage((current) => Math.max(1, current - 1)) }}>Trang trước</button><button type="button" disabled={page >= totalPages} onClick={() => { setLoading(true); setPage((current) => Math.min(totalPages, current + 1)) }}>Trang sau</button></div></nav>}
          </div>
        )}
      </div>
    </Container>
  )
}

function ExerciseCard({
  exercise,
  expanded,
  onToggle,
  role,
  deleting,
  onStatusChange,
  onEdit,
}: {
  exercise: Exercise
  expanded: boolean
  onToggle: () => void
  role: 'admin' | 'teacher'
  deleting: boolean
  onStatusChange: () => void
  onEdit: (mode: 'edit-shared' | 'edit-personal' | 'copy-personal' | 'suggest-shared') => void
}) {
  const isWordQuestion = exercise.source === 'teacher_docx' || exercise.sourceKind === 'teacher_docx'
  const isEditableType = exercise.questionType === 'choice' || exercise.questionType === 'choice_blank'
  return (
    <article className={`exercise-library-card ${expanded ? 'is-expanded' : ''}`}>
      {exercise.isAiGenerated && (
        <span
          className="exercise-library-ai-badge"
          title="Câu hỏi được tạo bằng AI"
          aria-label="Câu hỏi được tạo bằng AI"
          role="img"
        >
          AI
        </span>
      )}
      <button
        onClick={onToggle}
        aria-expanded={expanded}
      >
        <div>
          <p>{exercise.prompt}</p>
          <div className="exercise-library-meta">
              <span>Hình khối: {SHAPE_LABELS[exercise.shapeKey] || exercise.shapeKey}</span>
              <span>Loại: {exercise.sourceLevel ? TEACHER_LEVEL_LABELS[exercise.sourceLevel] || exercise.sourceLevel : 'Chưa phân loại'}</span>
              <span>Dạng: {exercise.sourceForm ?? (exercise.sourceCategory ? teacherSourceCategoryLabel(exercise.shapeKey, exercise.sourceCategory, exercise.sourceCategoryRaw, exercise.id) : 'Chưa phân loại')}</span>
              {isWordQuestion && <span className={`exercise-library-review-status ${exercise.status === 'published' ? 'is-approved' : 'is-pending'}`}>{exercise.status === 'published' ? 'Đã phát hành' : 'Cần hoàn thiện'}</span>}
          </div>
        </div>
        <i aria-hidden="true">{expanded ? '−' : '+'}</i>
      </button>

      {expanded && (
        <div className="exercise-library-detail">
          <div>
            <MathPrompt text={exercise.prompt} />
            <QuestionAssetFigure assetSpec={exercise.assetSpec} />
          </div>

          <section>
            <h3>Đáp án</h3>
            <p className="exercise-library-answer">
              <MathSpan text={exercise.answer} />
            </p>
          </section>

          {exercise.explanation && (
            <section><h3>Giải thích</h3><MathPrompt text={exercise.explanation} /></section>
          )}

          {isWordQuestion && <section><h3>Đối chiếu nguồn</h3><p>{exercise.classificationLine}</p>{exercise.source === 'teacher_docx' && <><p>{exercise.status === 'published' ? 'Đã đối chiếu nội dung, đáp án và hình (nếu có).' : exercise.sourceMediaCount ? `${exercise.sourceMediaCount} hình/đối tượng ảnh trong file gốc chưa được dựng lại hoặc duyệt.` : 'Không phát hiện ảnh nhúng trong câu.'}</p>{exercise.sourceMedia?.map((media, index) => media.url ? <figure key={index} className="exercise-library-source-media"><img src={media.url} alt={`Ảnh gốc ${index + 1} của câu ${exercise.sourceItemNo ?? exercise.id}`} loading="lazy" /><figcaption>Ảnh gốc {index + 1} trong file Word</figcaption></figure> : <p key={index}>Đối tượng ảnh {index + 1} là WMF, cần mở file Word để đối chiếu.</p>)}</>}{exercise.manualReviewNote && <p role="alert">{exercise.manualReviewNote}</p>}{exercise.status !== 'published' && (exercise.reviewIssues?.length ? <ul>{exercise.reviewIssues.map((issue) => <li key={issue}>{REVIEW_ISSUE_LABELS[issue] || issue}</li>)}</ul> : <p>Văn bản được trích xuất đầy đủ; vẫn cần kiểm tra nội dung và đáp án trước khi phát hành.</p>)}</section>}

          {exercise.source !== 'teacher_docx' && <div className="exercise-library-source exercise-library-editor-actions">
            {isEditableType && exercise.source === 'exercise_bank' && role === 'admin' && <button type="button" onClick={() => onEdit('edit-shared')}>Sửa câu</button>}
            {isEditableType && exercise.source === 'exercise_bank' && role === 'teacher' && <><button type="button" onClick={() => onEdit('copy-personal')}>Sao chép để sửa</button><button type="button" onClick={() => onEdit('suggest-shared')}>Đề xuất sửa</button></>}
            {isEditableType && exercise.source === 'teacher_exercises' && <button type="button" onClick={() => onEdit('edit-personal')}>Sửa câu</button>}
            {!isEditableType && <span>Biên tập dạng câu này sẽ được bổ sung sau.</span>}
            {(role === 'admin' || exercise.source === 'teacher_exercises') && <button type="button" onClick={onStatusChange} disabled={deleting} className="exercise-library-delete">{deleting ? 'Đang xử lý...' : exercise.status === 'archived' ? 'Khôi phục' : 'Ngừng dùng'}</button>}
          </div>}
        </div>
      )}
    </article>
  )
}
