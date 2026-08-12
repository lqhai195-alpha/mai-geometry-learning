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
      <div className="flex min-h-[80vh] items-center justify-center bg-slate-950 text-slate-400">
        Vui lòng đăng nhập để xem kho bài tập.
      </div>
    )
  }

  if (user.role !== 'teacher' && user.role !== 'admin') {
    return (
      <div className="flex min-h-[80vh] items-center justify-center bg-slate-950 text-slate-400">
        Chỉ Teacher/Admin mới có quyền xem kho bài tập.
      </div>
    )
  }

  return (
    <div className="min-h-[100vh] bg-slate-950 text-white">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-900 px-6 py-4">
        <h1 className="text-2xl font-bold text-white mb-2">📚 Kho Bài Tập</h1>
        <p className="text-slate-400 text-sm">
          {user.role === 'admin' ? 'Quản lý tất cả bài tập hệ thống' : 'Xem bài tập cá nhân và kho hệ thống'}
        </p>
      </div>

      {/* Filters */}
      <div className="border-b border-slate-800 bg-slate-900 px-6 py-3">
        <div className="flex gap-2">
          {[
            { value: 'all' as const, label: '📋 Tất cả' },
            { value: 'bank' as const, label: '🏦 Kho hệ thống' },
            ...(user.role === 'teacher'
              ? [{ value: 'teacher' as const, label: '👨‍🏫 Bài tập cá nhân' }]
              : []),
          ].map((option) => (
            <button
              key={option.value}
              onClick={() => {
                setFilter(option.value)
                setLoading(true)
              }}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                filter === option.value
                  ? 'bg-cyan-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="px-6 py-6">
        {error && (
          <div className="mb-4 rounded-lg border border-red-500/50 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        )}

        {loading && (
          <div className="flex justify-center py-12">
            <div className="animate-pulse text-slate-400">Đang tải bài tập...</div>
          </div>
        )}

        {data && !loading && (
          <div className="space-y-6">
            {/* Exercise Bank */}
            {(filter === 'all' || filter === 'bank') && data.exerciseBank.length > 0 && (
              <div>
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-cyan-400">
                  🏦 Kho Hệ Thống ({data.exerciseBank.length})
                </h2>
                <div className="space-y-3">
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
              </div>
            )}

            {/* Teacher Exercises */}
            {(filter === 'all' || filter === 'teacher') && data.teacherExercises.length > 0 && (
              <div>
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-cyan-400">
                  👨‍🏫 Bài Tập Cá Nhân ({data.teacherExercises.length})
                </h2>
                <div className="space-y-3">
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
              </div>
            )}

            {!data.exerciseBank.length && !data.teacherExercises.length && (
              <div className="text-center py-12 text-slate-400">
                Chưa có bài tập nào.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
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
    <div className="rounded-lg border border-slate-700 bg-slate-800 transition hover:border-slate-600">
      <button
        onClick={onToggle}
        className="w-full px-4 py-3 text-left hover:bg-slate-700/50 transition"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="font-medium text-white truncate">{exercise.prompt}</span>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="inline-block px-2 py-1 rounded bg-slate-700 text-slate-300">
                📐 {exercise.shapeKey}
              </span>
              <span className="inline-block px-2 py-1 rounded bg-slate-700 text-slate-300">
                {TOPIC_LABELS[exercise.topic] || exercise.topic}
              </span>
              <span className="inline-block px-2 py-1 rounded bg-slate-700 text-slate-300">
                {QUESTION_TYPE_LABELS[exercise.questionType] || exercise.questionType}
              </span>
              {exercise.difficulty && (
                <span className="inline-block px-2 py-1 rounded bg-slate-700 text-slate-300">
                  {DIFFICULTY_LABELS[exercise.difficulty] || exercise.difficulty}
                </span>
              )}
            </div>
          </div>
          <div className="text-slate-400 flex-shrink-0">
            {expanded ? '▼' : '▶'}
          </div>
        </div>
      </button>

      {expanded && (
        <div className="border-t border-slate-700 px-4 py-3 bg-slate-700/30 space-y-3">
          <div>
            <MathPrompt text={exercise.prompt} className="text-sm text-white" />
          </div>

          {exercise.options && exercise.options.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-400 mb-1">TỰA LỰA CHỌN:</p>
              <ul className="text-sm text-slate-200 space-y-1">
                {exercise.options.map((option, idx) => (
                  <li key={idx} className="ml-2">
                    <MathSpan text={typeof option === 'string' ? option : JSON.stringify(option)} />
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-slate-400 mb-1">ĐÁP ÁN:</p>
            <p className="text-sm text-emerald-300 font-medium">
              <MathSpan text={exercise.answer} />
            </p>
          </div>

          {exercise.explanation && (
            <div>
              <p className="text-xs font-semibold text-slate-400 mb-1">GIẢI THÍCH:</p>
            <p className="text-sm text-slate-300">
              <MathPrompt text={exercise.explanation} />
            </p>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <span className="text-xs text-slate-500">
              ID: {exercise.id.substring(0, 8)}
            </span>
            <span className="text-xs text-slate-500">
              {exercise.source === 'exercise_bank' ? '🏦 Hệ thống' : '👨‍🏫 Cá nhân'}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
