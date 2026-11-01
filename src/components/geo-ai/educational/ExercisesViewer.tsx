'use client'

import { useEffect, useMemo, useState } from 'react'
import type { LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import { MathPrompt, MathSpan } from './MathPrompt'
import { QuestionAssetFigure } from '@/components/assessment/QuestionAssetFigure'
import { teacherCategoryLabel, teacherSourceCategoryLabel, TEACHER_LEVEL_LABELS } from '@/modules/assessment/domain/teacherDocxTaxonomy'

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
  sourceCategoryRaw?: string | null
  classificationLine?: string
  reviewIssues?: string[]
  manualReviewNote?: string | null
  sourceMediaCount?: number
  sourceMedia?: Array<{ mimeType: string; url: string | null }>
  isAiGenerated?: boolean
  createdAt?: number
}

type ExercisesData = {
  exerciseBank: Exercise[]
  teacherExercises: Exercise[]
  teacherDocx?: Exercise[]
  reviewSummary?: { total: number; published: number; needsReview: number }
  pagination?: { page: number; pageSize: number; total: number }
  taxonomy?: Array<{ shapeKey: string; level: string; category: string; count: number }>
}

const TOPIC_LABELS: Record<string, string> = {
  recognition: 'Nhận biết',
  objects: 'Đối tượng',
  formulas: 'Công thức',
  matching: 'Ghép cặp',
  self: 'Tự đánh giá',
  custom: 'Vận dụng',
}

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Dễ',
  medium: 'Trung bình',
  hard: 'Khó',
}

const QUESTION_TYPE_LABELS: Record<string, string> = {
  choice: 'Chọn đáp án',
  choice_blank: 'Ô trống A/B/C/D',
  blank: 'Điền chỗ trống',
  matching: 'Ghép cặp',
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

const PRACTICE_TOPIC_LABELS: Record<string, string> = {
  fundamentals: 'Kiến thức cơ bản', structure: 'Cấu tạo', spatial: 'Không gian', formula: 'Công thức',
  direct_calculation: 'Tính trực tiếp', inverse_calculation: 'Tính ngược', units_estimation: 'Đơn vị và ước lượng',
  real_world: 'Vận dụng thực tế', reasoning: 'So sánh và suy luận',
}

const VISUAL_TYPE_LABELS: Record<string, string> = { text: 'Không hình', svg: 'SVG hình học', photo: 'Ảnh / hình vẽ', mixed: 'Nhiều hình' }
const CATEGORY_ORDER = ['elements', 'surface_area', 'volume']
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
  const [filter, setFilter] = useState<'all' | 'bank' | 'teacher' | 'docx'>('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [shapeFilter, setShapeFilter] = useState('all')
  const [difficultyFilter, setDifficultyFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [practiceTopicFilter, setPracticeTopicFilter] = useState('all')
  const [visualTypeFilter, setVisualTypeFilter] = useState('all')
  const [sourceLevelFilter, setSourceLevelFilter] = useState('all')
  const [sourceCategoryFilter, setSourceCategoryFilter] = useState('all')
  const [reviewStatusFilter, setReviewStatusFilter] = useState('all')
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [page, setPage] = useState(1)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    if (!user || (user.role !== 'teacher' && user.role !== 'admin')) {
      setError('Chỉ Teacher/Admin mới xem được kho bài tập.')
      setLoading(false)
      return
    }

    const controller = new AbortController()
    let active = true
    const params = new URLSearchParams({
      filter, page: String(page), pageSize: filter === 'docx' ? '24' : '60', shape: shapeFilter, difficulty: difficultyFilter,
      questionType: typeFilter, practiceTopic: practiceTopicFilter, visualType: visualTypeFilter,
      sourceLevel: sourceLevelFilter, sourceCategory: sourceCategoryFilter, reviewStatus: reviewStatusFilter,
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
  }, [user, filter, page, shapeFilter, difficultyFilter, typeFilter, practiceTopicFilter, visualTypeFilter, sourceLevelFilter, sourceCategoryFilter, reviewStatusFilter, search])

  const filteredData = useMemo<ExercisesData | null>(() => data, [data])
  const availableLevels = LEVEL_ORDER.filter((level) => data?.taxonomy?.some((item) =>
    item.shapeKey === shapeFilter && item.level === level))
  const availableCategories = CATEGORY_ORDER.filter((category) => data?.taxonomy?.some((item) =>
    item.shapeKey === shapeFilter && item.level === sourceLevelFilter && item.category === category))
  const totalPages = Math.max(1, Math.ceil((data?.pagination?.total ?? 0) / (data?.pagination?.pageSize ?? 60)))
  const activeAdvancedFilters = (filter === 'docx'
    ? [reviewStatusFilter]
    : [practiceTopicFilter, difficultyFilter, typeFilter, visualTypeFilter]).filter((value) => value !== 'all').length
  function changeFilter(action: () => void) { setPage(1); setLoading(true); action() }
  function clearFilters() {
    setSearch('')
    setShapeFilter('all')
    setDifficultyFilter('all')
    setTypeFilter('all')
    setPracticeTopicFilter('all')
    setVisualTypeFilter('all')
    setSourceLevelFilter('all')
    setSourceCategoryFilter('all')
    setReviewStatusFilter('all')
    setPage(1)
    setLoading(true)
  }

  async function deleteExercise(exercise: Exercise) {
    if (user?.role !== 'admin' || exercise.source !== 'exercise_bank') return
    const confirmed = window.confirm('Xoá câu hỏi này khỏi Kho đề? Các bài đã bắt đầu vẫn giữ nguyên bản chụp cũ.')
    if (!confirmed) return
    setDeletingId(exercise.id)
    setError(null)
    try {
      const response = await fetch(`/api/exercises/${encodeURIComponent(exercise.id)}`, { method: 'DELETE' })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(payload.error ?? 'Không thể xoá câu hỏi.')
      setData((current) => current ? {
        ...current,
        exerciseBank: current.exerciseBank.filter((item) => item.id !== exercise.id),
        pagination: current.pagination ? { ...current.pagination, total: Math.max(0, current.pagination.total - 1) } : undefined,
      } : current)
      setExpandedId((current) => current === exercise.id ? null : current)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể xoá câu hỏi.')
    } finally {
      setDeletingId(null)
    }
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

      <nav className={`exercise-library-filters${user.role === 'teacher' ? ' is-teacher' : ''}`} aria-label="Lọc kho bài tập">
          {[
            { value: 'all' as const, label: 'Đang dùng' },
            { value: 'bank' as const, label: 'Kho hệ thống' },
            { value: 'docx' as const, label: 'Đề Word' },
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
                  setSourceCategoryFilter('all')
                }
              })}
              className={filter === option.value ? 'is-active' : ''}
              aria-pressed={filter === option.value}
            >
              {option.label}
            </button>
          ))}
      </nav>

      <section className="exercise-library-refine" aria-label="Bộ lọc chi tiết">
        <label><span>Hình khối</span><select value={shapeFilter} onChange={(event) => changeFilter(() => {
          setShapeFilter(event.target.value)
          setSourceLevelFilter('all')
          setSourceCategoryFilter('all')
        })}><option value="all">Tất cả hình khối</option>{Object.entries(SHAPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        {filter !== 'teacher' && <>
          <label><span>Loại</span><select value={sourceLevelFilter} disabled={shapeFilter === 'all'} onChange={(event) => changeFilter(() => {
            setSourceLevelFilter(event.target.value)
            setSourceCategoryFilter('all')
          })}><option value="all">{shapeFilter === 'all' ? 'Chọn hình khối trước' : 'Tất cả loại'}</option>{availableLevels.map((level) => <option key={level} value={level}>{TEACHER_LEVEL_LABELS[level]}</option>)}</select></label>
          <label><span>Dạng</span><select value={sourceCategoryFilter} disabled={sourceLevelFilter === 'all'} onChange={(event) => changeFilter(() => setSourceCategoryFilter(event.target.value))}><option value="all">{sourceLevelFilter === 'all' ? 'Chọn loại trước' : 'Tất cả dạng'}</option>{availableCategories.map((category) => <option key={category} value={category}>{teacherCategoryLabel(shapeFilter, category)}</option>)}</select></label>
        </>}
        <label><span>Tìm câu hỏi</span><input value={search} onChange={(event) => changeFilter(() => setSearch(event.target.value))} placeholder="Nhập nội dung câu hỏi..." /></label>
        <button type="button" className="exercise-library-advanced-trigger" aria-expanded={showAdvancedFilters} aria-controls="exercise-library-advanced" onClick={() => setShowAdvancedFilters((open) => !open)}>
          Bộ lọc nâng cao{activeAdvancedFilters > 0 ? ` (${activeAdvancedFilters})` : ''}
          <span aria-hidden="true">{showAdvancedFilters ? '−' : '+'}</span>
        </button>
        <div id="exercise-library-advanced" className={`exercise-library-advanced${showAdvancedFilters ? ' is-open' : ''}`}>
          {filter === 'docx' && <>
            <label><span>Trạng thái duyệt</span><select value={reviewStatusFilter} onChange={(event) => changeFilter(() => setReviewStatusFilter(event.target.value))}><option value="all">Tất cả trạng thái</option><option value="published">Đã duyệt</option><option value="needs_review">Chờ soát</option></select></label>
          </>}
          {filter !== 'docx' && <>
          <label><span>Nhóm kiến thức</span><select value={practiceTopicFilter} onChange={(event) => changeFilter(() => setPracticeTopicFilter(event.target.value))}><option value="all">Tất cả nhóm</option>{Object.entries(PRACTICE_TOPIC_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label><span>Mức độ</span><select value={difficultyFilter} onChange={(event) => changeFilter(() => setDifficultyFilter(event.target.value))}><option value="all">Tất cả mức độ</option><option value="easy">Dễ</option><option value="medium">Trung bình</option><option value="hard">Khó</option></select></label>
          <label><span>Dạng câu</span><select value={typeFilter} onChange={(event) => changeFilter(() => setTypeFilter(event.target.value))}><option value="all">Tất cả dạng câu</option><option value="choice">Chọn đáp án</option><option value="choice_blank">Ô trống A/B/C/D</option></select></label>
          <label><span>Minh họa</span><select value={visualTypeFilter} onChange={(event) => changeFilter(() => setVisualTypeFilter(event.target.value))}><option value="all">Tất cả kiểu</option>{Object.entries(VISUAL_TYPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          </>}
        </div>
        {(search || shapeFilter !== 'all' || sourceLevelFilter !== 'all' || sourceCategoryFilter !== 'all' || activeAdvancedFilters > 0) && <button type="button" className="exercise-library-clear-filters" onClick={clearFilters}>Xóa bộ lọc</button>}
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
            {(filter === 'all' || filter === 'bank') && filteredData.exerciseBank.length > 0 && (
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
                      canDelete={user.role === 'admin'}
                      deleting={deletingId === exercise.id}
                      onDelete={() => void deleteExercise(exercise)}
                    />
                  ))}
                </div>
              </section>
            )}

            {(filter === 'all' || filter === 'teacher') && filteredData.teacherExercises.length > 0 && (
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
                      canDelete={false}
                      deleting={false}
                      onDelete={() => undefined}
                    />
                  ))}
                </div>
              </section>
            )}

            {filter === 'docx' && <section>
              <h2>Đề Word <span>{filteredData.pagination?.total ?? filteredData.teacherDocx?.length}</span></h2>
              {filteredData.reviewSummary && <div className="exercise-library-review-summary" aria-label="Tình trạng đề Word"><span><strong>{filteredData.reviewSummary.total}</strong> câu từ 9 bộ đề</span><span><strong>{filteredData.reviewSummary.published}</strong> đã phát hành</span>{filteredData.reviewSummary.needsReview > 0 && <span><strong>{filteredData.reviewSummary.needsReview}</strong> cần hoàn thiện dữ liệu</span>}</div>}
              {Boolean(filteredData.reviewSummary?.needsReview) && <p className="exercise-library-review-note">Câu thiếu hình, công thức hoặc phương án chỉ vào bài luyện sau khi phục hồi đầy đủ.</p>}
              <div className="exercise-library-list">{filteredData.teacherDocx?.map((exercise) => <ExerciseCard key={exercise.id} exercise={exercise} expanded={expandedId === exercise.id} onToggle={() => setExpandedId(expandedId === exercise.id ? null : exercise.id)} canDelete={false} deleting={false} onDelete={() => undefined} />)}</div>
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
  canDelete,
  deleting,
  onDelete,
}: {
  exercise: Exercise
  expanded: boolean
  onToggle: () => void
  canDelete: boolean
  deleting: boolean
  onDelete: () => void
}) {
  const isWordQuestion = exercise.source === 'teacher_docx' || exercise.sourceKind === 'teacher_docx'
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
              {exercise.sourceLevel && <span>Loại: {TEACHER_LEVEL_LABELS[exercise.sourceLevel] || exercise.sourceLevel}</span>}
              {exercise.sourceCategory && <span>Dạng: {teacherSourceCategoryLabel(exercise.shapeKey, exercise.sourceCategory, exercise.sourceCategoryRaw, exercise.id)}</span>}
              {exercise.source === 'exercise_bank' && !exercise.sourceLevel && <span>Chưa có nhãn loại/dạng theo đề Word</span>}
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

          {exercise.options && exercise.options.length > 0 && (
            <section>
              <h3>Lựa chọn</h3>
              <ul>
                {exercise.options.map((option, idx) => (
                  <li key={idx}>
                    <MathSpan text={typeof option === 'string' ? option : JSON.stringify(option)} />
                  </li>
                ))}
              </ul>
            </section>
          )}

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

          <section><h3>Thông tin kỹ thuật</h3><p>{[
            TOPIC_LABELS[exercise.topic] || exercise.topic,
            exercise.practiceTopicCode && (PRACTICE_TOPIC_LABELS[exercise.practiceTopicCode] || exercise.practiceTopicCode),
            exercise.visualType && (VISUAL_TYPE_LABELS[exercise.visualType] || exercise.visualType),
            QUESTION_TYPE_LABELS[exercise.questionType] || exercise.questionType,
            exercise.difficulty && (DIFFICULTY_LABELS[exercise.difficulty] || exercise.difficulty),
          ].filter(Boolean).join(' · ')}</p></section>

          <div className="exercise-library-source">
            <span>Mã: {exercise.id}</span>
            <span>{exercise.source === 'exercise_bank' ? 'Hệ thống' : exercise.source === 'teacher_docx' ? 'Đề Word' : 'Cá nhân'}</span>
            {exercise.status && <span>{exercise.status === 'published' ? 'Đã phát hành' : exercise.status === 'needs_review' ? 'Cần hoàn thiện' : exercise.status}</span>}
            {exercise.sourceFile && <span>Nguồn: {exercise.sourceFile}</span>}
            {canDelete && <button type="button" onClick={onDelete} disabled={deleting} className="exercise-library-delete" aria-label="Xoá câu hỏi">{deleting ? 'Đang xoá...' : 'Xoá câu'}</button>}
          </div>
        </div>
      )}
    </article>
  )
}
