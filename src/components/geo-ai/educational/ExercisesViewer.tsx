'use client'

import { useEffect, useState } from 'react'
import type { LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import { MathPrompt, MathSpan } from './MathPrompt'

type Exercise = {
  id: string
  shapeKey: string
  topic: string
  questionType: string
  difficulty?: string
  prompt: string
  options?: string[] | any[]
  answer: string
  explanation?: string
  source: 'exercise_bank' | 'teacher_exercises'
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
}

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Dễ',
  medium: 'Trung bình',
  hard: 'Khó',
}

const QUESTION_TYPE_LABELS: Record<string, string> = {
  choice: 'Trắc nghiệm',
  blank: 'Điền chỗ trống',
  matching: 'Ghép cặp',
}

export function ExercisesViewer({ user }: { user: LearningUser | null }) {
  const [data, setData] = useState<ExercisesData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'bank' | 'teacher'>('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)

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

  if (!user) {
    return (
      <main id="main-content" className="exercise-library-state"><b>Cần đăng nhập</b><p>Vui lòng đăng nhập để xem kho bài tập.</p></main>
    )
  }

  if (user.role !== 'teacher' && user.role !== 'admin') {
    return (
      <main id="main-content" className="exercise-library-state"><b>Không có quyền truy cập</b><p>Chỉ giáo viên và quản trị viên mới xem được kho bài tập.</p></main>
    )
  }

  return (
    <main id="main-content" className="exercise-library-shell">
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

      <div className="exercise-library-content">
        {error && (
          <div className="exercise-library-error" role="alert">{error}</div>
        )}

        {loading && (
          <div className="exercise-library-loading"><span aria-hidden="true" /><p>Đang tải bài tập...</p></div>
        )}

        {data && !loading && (
          <div className="exercise-library-groups">
            {(filter === 'all' || filter === 'bank') && data.exerciseBank.length > 0 && (
              <section>
                <h2>Kho hệ thống <span>{data.exerciseBank.length}</span></h2>
                <div className="exercise-library-list">
                  {data.exerciseBank.map((exercise) => (
                    <ExerciseCard
                      key={exercise.id}
                      exercise={exercise}
                      expanded={expandedId === exercise.id}
                      onToggle={() =>
                        setExpandedId(expandedId === exercise.id ? null : exercise.id)
                      }
                    />
                  ))}
                </div>
              </section>
            )}

            {(filter === 'all' || filter === 'teacher') && data.teacherExercises.length > 0 && (
              <section>
                <h2>Bài tập cá nhân <span>{data.teacherExercises.length}</span></h2>
                <div className="exercise-library-list">
                  {data.teacherExercises.map((exercise) => (
                    <ExerciseCard
                      key={exercise.id}
                      exercise={exercise}
                      expanded={expandedId === exercise.id}
                      onToggle={() =>
                        setExpandedId(expandedId === exercise.id ? null : exercise.id)
                      }
                    />
                  ))}
                </div>
              </section>
            )}

            {!data.exerciseBank.length && !data.teacherExercises.length && (
              <div className="exercise-library-empty"><b>Kho bài tập đang trống</b><p>Chưa có nội dung phù hợp với bộ lọc này.</p></div>
            )}
          </div>
        )}
      </div>
    </main>
  )
}

function ExerciseCard({
  exercise,
  expanded,
  onToggle,
}: {
  exercise: Exercise
  expanded: boolean
  onToggle: () => void
}) {
  return (
    <article className={`exercise-library-card ${expanded ? 'is-expanded' : ''}`}>
      <button
        onClick={onToggle}
        aria-expanded={expanded}
      >
        <div>
          <p>{exercise.prompt}</p>
          <div className="exercise-library-meta">
              <span>{exercise.shapeKey}</span>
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
          </div>
        </div>
      )}
    </article>
  )
}
