'use client'

import { useEffect, useMemo, useState } from 'react'
import type { LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import { MathPrompt, MathSpan } from './MathPrompt'
import { QuestionAssetFigure } from '@/components/assessment/QuestionAssetFigure'

type Exercise = {
  id: string
  shapeKey: string
  gradeLevel?: number
  topic: string
  skillCode?: string
  subtopicCode?: string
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
  source: 'exercise_bank' | 'teacher_exercises'
  isAiGenerated?: boolean
  createdAt?: number
}

type ExercisesData = {
  exerciseBank: Exercise[]
  teacherExercises: Exercise[]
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

export function ExercisesViewer({ user, embedded = false }: { user: LearningUser | null; embedded?: boolean }) {
  const [data, setData] = useState<ExercisesData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'bank' | 'teacher'>('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [shapeFilter, setShapeFilter] = useState('all')
  const [difficultyFilter, setDifficultyFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    if (!user || (user.role !== 'teacher' && user.role !== 'admin')) {
      setError('Chỉ Teacher/Admin mới xem được kho bài tập.')
      setLoading(false)
      return
    }

    fetch(`/api/exercises/all?filter=${filter}`, { cache: 'no-store' })
      .then((res) => res.ok ? res.json() : Promise.reject(new Error(res.statusText)))
      .then((data) => {
        setData(data)
        setError(null)
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Không thể tải bài tập')
        setData(null)
      })
      .finally(() => setLoading(false))
  }, [user, filter])

  const filteredData = useMemo<ExercisesData | null>(() => {
    if (!data) return null
    const query = search.trim().toLocaleLowerCase('vi')
    const matches = (exercise: Exercise) => (
      (shapeFilter === 'all' || exercise.shapeKey === shapeFilter)
      && (difficultyFilter === 'all' || exercise.difficulty === difficultyFilter)
      && (typeFilter === 'all' || exercise.questionType === typeFilter)
      && (!query || `${exercise.prompt} ${exercise.explanation ?? ''} ${exercise.subtopicCode ?? ''}`.toLocaleLowerCase('vi').includes(query))
    )
    return {
      exerciseBank: data.exerciseBank.filter(matches),
      teacherExercises: data.teacherExercises.filter(matches),
    }
  }, [data, difficultyFilter, search, shapeFilter, typeFilter])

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
    <Container id={embedded ? undefined : 'main-content'} className="exercise-library-shell">
      <header className="exercise-library-heading">
        <div><span>Thư viện nội dung</span><h1>Kho bài tập</h1></div>
        <p>
          {user.role === 'admin' ? 'Quản lý tất cả bài tập hệ thống' : 'Xem bài tập cá nhân và kho hệ thống'}
        </p>
      </header>

      <nav className="exercise-library-filters" aria-label="Lọc kho bài tập">
          {[
            { value: 'all' as const, label: 'Tất cả' },
            { value: 'bank' as const, label: 'Kho hệ thống' },
            ...(user.role === 'teacher'
              ? [{ value: 'teacher' as const, label: 'Bài tập cá nhân' }]
              : []),
          ].map((option) => (
            <button
              key={option.value}
              onClick={() => {
                setFilter(option.value)
                setLoading(true)
              }}
              className={filter === option.value ? 'is-active' : ''}
              aria-pressed={filter === option.value}
            >
              {option.label}
            </button>
          ))}
      </nav>

      <section className="exercise-library-refine" aria-label="Bộ lọc chi tiết">
        <label><span>Tìm câu hỏi</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nhập nội dung, kỹ năng..." /></label>
        <label><span>Hình khối</span><select value={shapeFilter} onChange={(event) => setShapeFilter(event.target.value)}><option value="all">Tất cả hình khối</option>{Object.entries(SHAPE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label><span>Mức độ</span><select value={difficultyFilter} onChange={(event) => setDifficultyFilter(event.target.value)}><option value="all">Tất cả mức độ</option><option value="easy">Dễ</option><option value="medium">Trung bình</option><option value="hard">Khó</option></select></label>
        <label><span>Dạng câu</span><select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option value="all">Tất cả dạng câu</option><option value="choice">Chọn đáp án</option><option value="choice_blank">Ô trống A/B/C/D</option></select></label>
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
                <h2>Kho hệ thống <span>{filteredData.exerciseBank.length}</span></h2>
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

            {!filteredData.exerciseBank.length && !filteredData.teacherExercises.length && (
              <div className="exercise-library-empty"><b>Kho bài tập đang trống</b><p>Chưa có nội dung phù hợp với bộ lọc này.</p></div>
            )}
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
              <span>{SHAPE_LABELS[exercise.shapeKey] || exercise.shapeKey}</span>
              <span>{TOPIC_LABELS[exercise.topic] || exercise.topic}</span>
              <span>{QUESTION_TYPE_LABELS[exercise.questionType] || exercise.questionType}</span>
              {exercise.difficulty && (
                <span>{DIFFICULTY_LABELS[exercise.difficulty] || exercise.difficulty}</span>
              )}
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

          <div className="exercise-library-source">
            <span>ID: {exercise.id.substring(0, 8)}</span>
            <span>{exercise.source === 'exercise_bank' ? 'Hệ thống' : 'Cá nhân'}</span>
            {exercise.status && <span>{exercise.status === 'published' ? 'Đã phát hành' : exercise.status}</span>}
            {exercise.sourceFile && <span>Nguồn: {exercise.sourceFile}</span>}
            {canDelete && <button type="button" onClick={onDelete} disabled={deleting} className="exercise-library-delete" aria-label="Xoá câu hỏi">{deleting ? 'Đang xoá...' : 'Xoá câu'}</button>}
          </div>
        </div>
      )}
    </article>
  )
}
