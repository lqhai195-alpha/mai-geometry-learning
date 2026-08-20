'use client'

import { useEffect, useMemo, useState } from 'react'
import { LessonShapeGlyph } from '@/components/dashboard/LessonShapeGlyph'
import { PracticePanel } from '@/components/geo-ai/educational/PracticePanel'
import { useStudentSession } from '@/components/student/StudentChrome'
import type { CoreLessonKey, LessonBand } from '@/modules/curriculum/domain/lesson'
import type { PracticeTopicCode, QuestionDifficulty } from '@/modules/assessment/domain/question'

type PracticeCatalog = {
  grades: Array<{ band: LessonBand; label: string; title: string; description: string }>
  lessons: Array<{
    key: CoreLessonKey
    title: string
    shortTitle: string
    band: LessonBand
    description: string
    practice: {
      attemptCount: number
      latestScore: number | null
      latestTotal: number | null
      latestAt: number | null
      bestScore10: number | null
    }
  }>
  activeSession: { id: string; shapeKey: CoreLessonKey; assessmentUnitKey: string | null; answeredCount: number; updatedAt: number } | null
  recentAttempts: Array<{ id: string; shapeKey: CoreLessonKey; score: number; total: number; createdAt: number }>
}

function formatDate(timestamp: number) {
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(timestamp * 1000))
}

function gradeFromBand(band: LessonBand) {
  return band === 'grade-7' ? 7 : band === 'grade-8' ? 8 : 9
}

const PRACTICE_TOPICS: Array<{ value: PracticeTopicCode | 'all'; label: string; description: string }> = [
  { value: 'all', label: 'Đủ kỹ năng', description: 'Bộ đề cân bằng toàn bộ kiến thức' },
  { value: 'fundamentals', label: 'Kiến thức cơ bản', description: 'Nhận diện và tính chất nền tảng' },
  { value: 'structure', label: 'Cấu tạo', description: 'Mặt, cạnh, đỉnh và quan hệ' },
  { value: 'spatial', label: 'Không gian', description: 'Khai triển, mặt cắt và hình chiếu' },
  { value: 'formula', label: 'Công thức', description: 'Hiểu và chọn đúng công thức' },
  { value: 'direct_calculation', label: 'Tính trực tiếp', description: 'Thay số và tính đúng đại lượng' },
  { value: 'inverse_calculation', label: 'Tính ngược', description: 'Tìm kích thước còn thiếu' },
  { value: 'units_estimation', label: 'Đơn vị', description: 'Đổi đơn vị, ước lượng, làm tròn' },
  { value: 'real_world', label: 'Thực tế', description: 'Mô hình hóa tình huống đời sống' },
  { value: 'reasoning', label: 'Suy luận', description: 'So sánh, tỉ lệ và phát hiện sai' },
]

const PRACTICE_DIFFICULTIES: Array<{ value: QuestionDifficulty | 'balanced'; label: string }> = [
  { value: 'balanced', label: 'Cân bằng' }, { value: 'easy', label: 'Dễ' }, { value: 'medium', label: 'Trung bình' }, { value: 'hard', label: 'Khó' },
]

export function SelfPracticeWorkspace({
  selectedLesson,
  selectedTopic,
  selectedDifficulty,
}: {
  selectedLesson: CoreLessonKey | null
  selectedTopic: PracticeTopicCode | null
  selectedDifficulty: QuestionDifficulty | null
}) {
  const session = useStudentSession()
  const [catalog, setCatalog] = useState<PracticeCatalog | null>(null)
  const [loading, setLoading] = useState(!selectedLesson)
  const [error, setError] = useState<string | null>(null)
  const [activeBand, setActiveBand] = useState<LessonBand>('grade-7')
  const [pendingLesson, setPendingLesson] = useState<CoreLessonKey | null>(null)
  const [busy, setBusy] = useState(false)
  const [practiceTopic, setPracticeTopic] = useState<PracticeTopicCode | 'all'>(selectedTopic ?? 'all')
  const [practiceDifficulty, setPracticeDifficulty] = useState<QuestionDifficulty | 'balanced'>(selectedDifficulty ?? 'balanced')

  async function loadCatalog() {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/student/practice', { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tải được không gian luyện tập.')
      setCatalog(data as PracticeCatalog)
      const activeLesson = (data as PracticeCatalog).lessons.find((lesson) => lesson.key === (data as PracticeCatalog).activeSession?.shapeKey)
      if (activeLesson) setActiveBand(activeLesson.band)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa tải được không gian luyện tập.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!selectedLesson) void loadCatalog()
  }, [selectedLesson])

  const lessonsByKey = useMemo(() => new Map(catalog?.lessons.map((lesson) => [lesson.key, lesson]) ?? []), [catalog])
  const visibleLessons = catalog?.lessons.filter((lesson) => lesson.band === activeBand) ?? []
  const learnerName = session?.user?.name.trim().split(/\s+/).at(-1) ?? 'em'

  async function startLesson(lessonKey: CoreLessonKey) {
    const desiredUnitKey = `self_practice:${lessonKey}:${practiceTopic === 'all' ? 'all' : practiceTopic}:${practiceDifficulty === 'balanced' ? 'balanced' : practiceDifficulty}`
    if (catalog?.activeSession && catalog.activeSession.assessmentUnitKey !== desiredUnitKey) {
      setPendingLesson(lessonKey)
      return
    }
    const params = new URLSearchParams({ lesson: lessonKey })
    if (practiceTopic !== 'all') params.set('topic', practiceTopic)
    if (practiceDifficulty !== 'balanced') params.set('difficulty', practiceDifficulty)
    window.location.assign(`/practice?${params.toString()}`)
  }

  async function replaceActiveSession() {
    if (!catalog?.activeSession || !pendingLesson) return
    setBusy(true)
    setError(null)
    try {
      const response = await fetch(`/api/student/assessment-sessions/${catalog.activeSession.id}/abandon`, { method: 'POST' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa thể tạo lượt mới.')
      const params = new URLSearchParams({ lesson: pendingLesson })
      if (practiceTopic !== 'all') params.set('topic', practiceTopic)
      if (practiceDifficulty !== 'balanced') params.set('difficulty', practiceDifficulty)
      window.location.assign(`/practice?${params.toString()}`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa thể tạo lượt mới.')
      setPendingLesson(null)
      setBusy(false)
    }
  }

  if (selectedLesson) {
    return (
      <main id="main-content" className="self-practice-player-shell">
        <PracticePanel
          shape={selectedLesson}
          source="self_practice"
          practiceTopicCode={selectedTopic ?? undefined}
          practiceDifficulty={selectedDifficulty ?? undefined}
          onClose={() => window.location.assign('/practice')}
        />
      </main>
    )
  }

  return (
    <main id="main-content" className="self-practice-page">
      <section className="self-practice-hero">
        <div>
          <span>Tự luyện theo nhịp của em</span>
          <h1>{learnerName} muốn ôn phần nào hôm nay?</h1>
          <p>Mỗi lượt gồm 10 câu đã được biên soạn theo từng hình. Không giới hạn thời gian và bài đang làm luôn được lưu lại.</p>
        </div>
        <div className="self-practice-hero-orbit" aria-hidden="true"><i /><i /><i /><span>10</span></div>
      </section>

      {loading && <div className="self-practice-skeleton" aria-label="Đang tải chủ đề"><i /><i /><i /></div>}
      {error && <div className="self-practice-error" role="alert"><strong>Chưa mở được trang luyện tập</strong><p>{error}</p><button type="button" onClick={() => void loadCatalog()}>Thử lại</button></div>}

      {!loading && catalog && <>
        {catalog.activeSession && <section className="self-practice-resume">
          <div className="self-practice-resume-glyph"><LessonShapeGlyph lessonKey={catalog.activeSession.shapeKey} /></div>
          <div><span>Lượt đang làm</span><h2>{lessonsByKey.get(catalog.activeSession.shapeKey)?.title ?? catalog.activeSession.shapeKey}</h2><p>Đã trả lời {catalog.activeSession.answeredCount}/10 câu · lưu lúc {formatDate(catalog.activeSession.updatedAt)}</p></div>
          <button type="button" onClick={() => void startLesson(catalog.activeSession!.shapeKey)}>Tiếp tục <span aria-hidden="true">→</span></button>
        </section>}

        <section className="self-practice-focus" aria-labelledby="practice-focus-title">
          <header><div><span>Mục tiêu lượt này</span><h2 id="practice-focus-title">Chọn đúng phần em muốn ôn</h2></div><p>Em có thể luyện cân bằng, tập trung vào một kỹ năng hoặc chọn riêng mức độ.</p></header>
          <div className="self-practice-focus-topics" role="group" aria-label="Chọn nội dung luyện tập">
            {PRACTICE_TOPICS.map((topic) => <button key={topic.value} type="button" className={practiceTopic === topic.value ? 'is-active' : ''} aria-pressed={practiceTopic === topic.value} onClick={() => setPracticeTopic(topic.value)}><b>{topic.label}</b><small>{topic.description}</small></button>)}
          </div>
          <div className="self-practice-focus-level" role="group" aria-label="Chọn mức độ">
            <span>Mức ưu tiên</span>{PRACTICE_DIFFICULTIES.map((difficulty) => <button key={difficulty.value} type="button" className={practiceDifficulty === difficulty.value ? 'is-active' : ''} aria-pressed={practiceDifficulty === difficulty.value} onClick={() => setPracticeDifficulty(difficulty.value)}>{difficulty.label}</button>)}
          </div>
          {practiceTopic !== 'all' && practiceDifficulty !== 'balanced' && <p className="self-practice-focus-note">Nếu nhóm kiến thức chưa đủ 10 câu ở mức này, đề sẽ bổ sung mức gần nhất nhưng vẫn giữ đúng nhóm em chọn.</p>}
        </section>

        <section className="self-practice-catalog" aria-labelledby="practice-catalog-title">
          <header>
            <div><span>Chọn chủ đề</span><h2 id="practice-catalog-title">Một hình, một mục tiêu rõ ràng</h2></div>
            <nav aria-label="Chọn khối">{catalog.grades.map((grade) => <button key={grade.band} type="button" className={activeBand === grade.band ? 'is-active' : ''} onClick={() => setActiveBand(grade.band)}>{grade.label}</button>)}</nav>
          </header>
          <div className="self-practice-grade-note"><b>{catalog.grades.find((grade) => grade.band === activeBand)?.title}</b><p>{catalog.grades.find((grade) => grade.band === activeBand)?.description}</p></div>
          <div className="self-practice-lesson-list">
            {visibleLessons.map((lesson, index) => <article key={lesson.key}>
              <div className="self-practice-lesson-index">{String(index + 1).padStart(2, '0')}</div>
              <div className="self-practice-lesson-glyph"><LessonShapeGlyph lessonKey={lesson.key} /></div>
              <div className="self-practice-lesson-copy"><span>Khối {gradeFromBand(lesson.band)}</span><h3>{lesson.title}</h3><p>{lesson.description}</p></div>
              <div className="self-practice-lesson-result"><strong>{lesson.practice.latestScore === null ? '—' : `${lesson.practice.latestScore}/${lesson.practice.latestTotal}`}</strong><small>{lesson.practice.attemptCount > 0 ? `${lesson.practice.attemptCount} lượt · cao nhất ${lesson.practice.bestScore10}/10` : 'Chưa tự luyện'}</small></div>
              <button type="button" onClick={() => void startLesson(lesson.key)}>{catalog.activeSession?.shapeKey === lesson.key ? 'Tiếp tục' : 'Bắt đầu 10 câu'} <span aria-hidden="true">→</span></button>
            </article>)}
          </div>
        </section>

        <section className="self-practice-history">
          <header><div><span>Gần đây</span><h2>Lịch sử tự luyện</h2></div><p>Mọi lượt được giữ trong hồ sơ học tập của em.</p></header>
          {catalog.recentAttempts.length > 0 ? <ol>{catalog.recentAttempts.map((attempt, index) => <li key={attempt.id}><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{lessonsByKey.get(attempt.shapeKey)?.title ?? attempt.shapeKey}</strong><small>{formatDate(attempt.createdAt)}</small></div><b>{attempt.score}/{attempt.total}</b></li>)}</ol> : <div className="self-practice-empty"><strong>Chưa có lượt tự luyện nào</strong><p>Chọn một chủ đề phía trên để bắt đầu bộ 10 câu đầu tiên.</p></div>}
        </section>
      </>}

      {pendingLesson && catalog?.activeSession && <div className="self-practice-confirm" role="dialog" aria-modal="true" aria-labelledby="replace-practice-title"><div>
        <span>Lượt đang làm chưa nộp</span><h2 id="replace-practice-title">Đổi sang {lessonsByKey.get(pendingLesson)?.title}?</h2><p>Lượt {lessonsByKey.get(catalog.activeSession.shapeKey)?.title} hiện tại sẽ được bỏ. Các kết quả đã nộp trước đây vẫn được giữ nguyên.</p>
        <footer><button type="button" onClick={() => setPendingLesson(null)} disabled={busy}>Tiếp tục lượt cũ</button><button type="button" className="is-confirm" onClick={() => void replaceActiveSession()} disabled={busy}>{busy ? 'Đang tạo...' : 'Bỏ lượt cũ và tạo đề mới'}</button></footer>
      </div></div>}
    </main>
  )
}
