'use client'

import { useEffect, useMemo, useState } from 'react'
import { LessonShapeGlyph } from '@/components/dashboard/LessonShapeGlyph'
import { PracticePanel } from '@/components/geo-ai/educational/PracticePanel'
import { useStudentSession } from '@/components/student/StudentChrome'
import type { CoreLessonKey, LessonBand } from '@/modules/curriculum/domain/lesson'
import type { PracticeTopicCode, QuestionDifficulty, TeacherQuestionCategory, TeacherQuestionLevel } from '@/modules/assessment/domain/question'
import { abandonPracticeSession, loadPracticeCatalog, type PracticeCatalog } from './practiceApi'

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
const TEACHER_LEVELS: Array<{ value: TeacherQuestionLevel | 'all'; label: string }> = [
  { value: 'all', label: 'Mọi loại' }, { value: 'nhận biết', label: 'Nhận biết' },
  { value: 'thông hiểu', label: 'Thông hiểu' }, { value: 'vận dụng', label: 'Vận dụng' },
]
const TEACHER_CATEGORIES: Array<{ value: TeacherQuestionCategory | 'all'; label: string }> = [
  { value: 'all', label: 'Mọi dạng' }, { value: 'elements', label: 'Yếu tố cơ bản' },
  { value: 'surface_area', label: 'Diện tích' }, { value: 'volume', label: 'Thể tích' },
]

export function SelfPracticeWorkspace({
  selectedLesson,
  selectedTopic,
  selectedDifficulty,
  selectedLevel,
  selectedCategory,
}: {
  selectedLesson: CoreLessonKey | null
  selectedTopic: PracticeTopicCode | null
  selectedDifficulty: QuestionDifficulty | null
  selectedLevel: TeacherQuestionLevel | null
  selectedCategory: TeacherQuestionCategory | null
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
  const [teacherLevel, setTeacherLevel] = useState<TeacherQuestionLevel | 'all'>(selectedLevel ?? 'all')
  const [teacherCategory, setTeacherCategory] = useState<TeacherQuestionCategory | 'all'>(selectedCategory ?? 'all')
  const [advancedOpen, setAdvancedOpen] = useState(selectedTopic !== null || selectedDifficulty !== null || selectedLevel !== null || selectedCategory !== null)

  function practiceUrl(lessonKey: CoreLessonKey) {
    const params = new URLSearchParams({ lesson: lessonKey })
    if (practiceTopic !== 'all') params.set('topic', practiceTopic)
    if (practiceDifficulty !== 'balanced') params.set('difficulty', practiceDifficulty)
    if (teacherLevel !== 'all') params.set('level', teacherLevel)
    if (teacherCategory !== 'all') params.set('category', teacherCategory)
    return `/practice?${params.toString()}`
  }

  function resumeUrl(active: NonNullable<PracticeCatalog['activeSession']>) {
    const [, shapeKey, topic, difficulty, level, category] = active.assessmentUnitKey?.split(':') ?? []
    const params = new URLSearchParams({ lesson: active.shapeKey })
    if (shapeKey === active.shapeKey) {
      if (topic && topic !== 'all') params.set('topic', topic)
      if (difficulty && difficulty !== 'balanced') params.set('difficulty', difficulty)
      if (level && level !== 'all') params.set('level', level)
      if (category && category !== 'all') params.set('category', category)
    }
    return `/practice?${params.toString()}`
  }

  async function loadCatalog() {
    setLoading(true)
    setError(null)
    try {
      const data = await loadPracticeCatalog()
      setCatalog(data)
      const activeLesson = data.lessons.find((lesson) => lesson.key === data.activeSession?.shapeKey)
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
  const hasCustomFilters = practiceTopic !== 'all' || practiceDifficulty !== 'balanced' || teacherLevel !== 'all' || teacherCategory !== 'all'

  async function startLesson(lessonKey: CoreLessonKey) {
    const baseUnitKey = `self_practice:${lessonKey}:${practiceTopic === 'all' ? 'all' : practiceTopic}:${practiceDifficulty === 'balanced' ? 'balanced' : practiceDifficulty}`
    const desiredUnitKey = teacherLevel !== 'all' || teacherCategory !== 'all'
      ? `${baseUnitKey}:${teacherLevel}:${teacherCategory}` : baseUnitKey
    if (catalog?.activeSession && catalog.activeSession.assessmentUnitKey !== desiredUnitKey) {
      setPendingLesson(lessonKey)
      return
    }
    window.location.assign(practiceUrl(lessonKey))
  }

  async function replaceActiveSession() {
    if (!catalog?.activeSession || !pendingLesson) return
    setBusy(true)
    setError(null)
    try {
      await abandonPracticeSession(catalog.activeSession.id)
      window.location.assign(practiceUrl(pendingLesson))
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
          teacherLevel={selectedLevel ?? undefined}
          teacherCategory={selectedCategory ?? undefined}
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
          <h1>Em muốn ôn hình nào hôm nay?</h1>
          <p>Mỗi lượt tối đa 10 câu đã duyệt, không giới hạn thời gian. Bài đang làm được tự động lưu.</p>
        </div>
        <div className="self-practice-hero-orbit" aria-hidden="true"><i /><i /><i /><span>10</span></div>
      </section>

      {loading && <div className="self-practice-skeleton" aria-label="Đang tải chủ đề"><i /><i /><i /></div>}
      {error && <div className="self-practice-error" role="alert"><strong>Chưa mở được trang luyện tập</strong><p>{error}</p><button type="button" onClick={() => void loadCatalog()}>Thử lại</button></div>}

      {!loading && catalog && <>
        {catalog.activeSession && <section className="self-practice-resume">
          <div className="self-practice-resume-glyph"><LessonShapeGlyph lessonKey={catalog.activeSession.shapeKey} /></div>
          <div><span>Lượt đang làm</span><h2>{lessonsByKey.get(catalog.activeSession.shapeKey)?.title ?? catalog.activeSession.shapeKey}</h2><p>Đã trả lời {catalog.activeSession.answeredCount}/{catalog.activeSession.questionCount} câu · lưu lúc {formatDate(catalog.activeSession.updatedAt)}</p></div>
          <button type="button" onClick={() => window.location.assign(resumeUrl(catalog.activeSession!))}>Tiếp tục <span aria-hidden="true">→</span></button>
        </section>}

        <details className="self-practice-advanced" open={advancedOpen} onToggle={(event) => setAdvancedOpen(event.currentTarget.open)}>
          <summary>Tùy chỉnh đề luyện <span>Chủ đề, độ khó và dạng câu</span></summary>
          <section className="self-practice-focus" aria-labelledby="practice-focus-title">
          <header><div><span>Tùy chỉnh</span><h2 id="practice-focus-title">Chọn phần em muốn ôn kỹ hơn</h2></div><p>Để mặc định, mỗi hình sẽ có một lượt tối đa 10 câu cân bằng.</p></header>
          <div className="self-practice-focus-topics" role="group" aria-label="Chọn nội dung luyện tập">
            {PRACTICE_TOPICS.map((topic) => <button key={topic.value} type="button" className={practiceTopic === topic.value ? 'is-active' : ''} aria-pressed={practiceTopic === topic.value} onClick={() => setPracticeTopic(topic.value)}><b>{topic.label}</b><small>{topic.description}</small></button>)}
          </div>
          <div className="self-practice-focus-level" role="group" aria-label="Chọn mức độ">
            <span>Mức ưu tiên</span>{PRACTICE_DIFFICULTIES.map((difficulty) => <button key={difficulty.value} type="button" className={practiceDifficulty === difficulty.value ? 'is-active' : ''} aria-pressed={practiceDifficulty === difficulty.value} onClick={() => setPracticeDifficulty(difficulty.value)}>{difficulty.label}</button>)}
          </div>
          <div className="self-practice-focus-level" role="group" aria-label="Chọn loại câu hỏi">
            <span>Loại câu</span>{TEACHER_LEVELS.map((level) => <button key={level.value} type="button" className={teacherLevel === level.value ? 'is-active' : ''} aria-pressed={teacherLevel === level.value} onClick={() => setTeacherLevel(level.value)}>{level.label}</button>)}
          </div>
          <div className="self-practice-focus-level" role="group" aria-label="Chọn dạng câu hỏi">
            <span>Dạng câu</span>{TEACHER_CATEGORIES.map((category) => <button key={category.value} type="button" className={teacherCategory === category.value ? 'is-active' : ''} aria-pressed={teacherCategory === category.value} onClick={() => setTeacherCategory(category.value)}>{category.label}</button>)}
          </div>
          {(teacherLevel !== 'all' || teacherCategory !== 'all') && <p className="self-practice-focus-note">Bộ lọc loại/dạng hiện áp dụng cho câu Word đã duyệt; các nhóm khác sẽ mở dần khi có thêm câu.</p>}
          {practiceTopic !== 'all' && <p className="self-practice-focus-note">Nếu nhóm này có dưới 10 câu đã duyệt, em sẽ luyện tất cả câu đang có theo thứ tự được trộn. Mức độ là ưu tiên; khi cần, đề bổ sung mức gần nhất trong cùng nhóm.</p>}
          </section>
        </details>

        <section className="self-practice-catalog" aria-labelledby="practice-catalog-title">
          <header>
            <div><span>{hasCustomFilters ? 'Đang dùng bộ lọc tùy chỉnh' : 'Mặc định: tối đa 10 câu cân bằng'}</span><h2 id="practice-catalog-title">Chọn hình để bắt đầu</h2></div>
            <nav aria-label="Chọn khối">{catalog.grades.map((grade) => <button key={grade.band} type="button" className={activeBand === grade.band ? 'is-active' : ''} onClick={() => setActiveBand(grade.band)}>{grade.label}</button>)}</nav>
          </header>
          <div className="self-practice-grade-note"><b>{catalog.grades.find((grade) => grade.band === activeBand)?.title}</b><p>{catalog.grades.find((grade) => grade.band === activeBand)?.description}</p></div>
          <div className="self-practice-lesson-list">
            {visibleLessons.map((lesson, index) => <article key={lesson.key}>
              <div className="self-practice-lesson-index">{String(index + 1).padStart(2, '0')}</div>
              <div className="self-practice-lesson-glyph"><LessonShapeGlyph lessonKey={lesson.key} /></div>
              <div className="self-practice-lesson-copy"><span>Khối {gradeFromBand(lesson.band)}</span><h3>{lesson.title}</h3><p>{lesson.description}</p></div>
              <div className="self-practice-lesson-result"><strong>{lesson.practice.latestScore === null ? '—' : `${lesson.practice.latestScore}/${lesson.practice.latestTotal}`}</strong><small>{lesson.practice.attemptCount > 0 ? `${lesson.practice.attemptCount} lượt · cao nhất ${lesson.practice.bestScore10}/10` : 'Chưa tự luyện'}</small></div>
              <button type="button" onClick={() => void startLesson(lesson.key)}>{catalog.activeSession?.shapeKey === lesson.key ? 'Tiếp tục' : 'Bắt đầu luyện'} <span aria-hidden="true">→</span></button>
            </article>)}
          </div>
        </section>

        <section className="self-practice-history">
          <header><div><span>Gần đây</span><h2>Lịch sử tự luyện</h2></div><p>Mọi lượt được giữ trong hồ sơ học tập của em.</p></header>
          {catalog.recentAttempts.length > 0 ? <ol>{catalog.recentAttempts.map((attempt, index) => <li key={attempt.id}><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{lessonsByKey.get(attempt.shapeKey)?.title ?? attempt.shapeKey}</strong><small>{formatDate(attempt.createdAt)}</small></div><b>{attempt.score}/{attempt.total}</b></li>)}</ol> : <div className="self-practice-empty"><strong>Chưa có lượt tự luyện nào</strong><p>Chọn một chủ đề phía trên để bắt đầu luyện.</p></div>}
        </section>
      </>}

      {pendingLesson && catalog?.activeSession && <div className="self-practice-confirm" role="dialog" aria-modal="true" aria-labelledby="replace-practice-title"><div>
        <span>Lượt đang làm chưa nộp</span><h2 id="replace-practice-title">Đổi sang {lessonsByKey.get(pendingLesson)?.title}?</h2><p>Lượt {lessonsByKey.get(catalog.activeSession.shapeKey)?.title} hiện tại sẽ được bỏ. Các kết quả đã nộp trước đây vẫn được giữ nguyên.</p>
        <footer><button type="button" onClick={() => setPendingLesson(null)} disabled={busy}>Tiếp tục lượt cũ</button><button type="button" className="is-confirm" onClick={() => void replaceActiveSession()} disabled={busy}>{busy ? 'Đang tạo...' : 'Bỏ lượt cũ và tạo đề mới'}</button></footer>
      </div></div>}
    </main>
  )
}
