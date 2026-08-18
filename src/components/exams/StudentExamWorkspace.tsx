'use client'

import { useEffect, useMemo, useState } from 'react'
import { LessonShapeGlyph } from '@/components/dashboard/LessonShapeGlyph'
import { PracticePanel } from '@/components/geo-ai/educational/PracticePanel'
import { MathPrompt, MathSpan } from '@/components/geo-ai/educational/MathPrompt'
import { useStudentSession } from '@/components/student/StudentChrome'
import type { ClassroomExamDifficulty } from '@/modules/assessment/domain/exam'
import { isCoreLessonKey, type CoreLessonKey } from '@/modules/curriculum/domain/lesson'
import type { PublicAssessmentQuestion } from '@/modules/assessment/domain/question'
import { QuestionAssetFigure } from '@/components/assessment/QuestionAssetFigure'

type ExamStatus = 'scheduled' | 'open' | 'closed' | 'results_published' | 'cancelled' | 'archived'

type StudentExam = {
  id: string
  classroomId: string
  classroomName: string
  title: string
  instructions: string | null
  shapeKey: string
  shapeKeys: string[]
  difficulty: ClassroomExamDifficulty
  questionCount: number
  openAt: number
  closeAt: number
  durationSeconds: number
  status: ExamStatus
  activeSession: { id: string; deadlineAt: number | null } | null
  submission: {
    id: string
    score: number | null
    total: number | null
    submittedAt: number
    resultReleaseState: string
  } | null
}

type ExamPayload = { exams: StudentExam[]; serverNow: number }

type PublishedResult = {
  exam: { id: string; title: string; classroomName: string; shapeKey: string; shapeKeys: string[]; difficulty: ClassroomExamDifficulty }
  submission: { id: string; score: number; total: number; submittedAt: number; answers?: Record<string, string> }
  detailLevel: 'score_only' | 'full_review'
  questions?: PublicAssessmentQuestion[]
  feedback?: Array<{ questionId: string; correct: boolean; expectedAnswer?: string; explanation?: string | null }>
}

const SHAPE_LABELS: Record<CoreLessonKey, string> = {
  rectangular_prism: 'Hình hộp chữ nhật',
  cube: 'Hình lập phương',
  triangular_prism: 'Lăng trụ đứng tam giác',
  quadrilateral_prism: 'Lăng trụ đứng tứ giác',
  triangular_pyramid: 'Hình chóp tam giác',
  square_pyramid: 'Hình chóp tứ giác đều',
  cylinder: 'Hình trụ',
  cone: 'Hình nón',
  sphere: 'Hình cầu',
}

function difficultyLabel(difficulty: ClassroomExamDifficulty) {
  if (difficulty === 'easy') return 'Dễ'
  if (difficulty === 'hard') return 'Khó'
  return 'Trung bình'
}

function examContentLabel(exam: Pick<StudentExam, 'shapeKey' | 'shapeKeys'>) {
  const shapeKeys = exam.shapeKeys?.length ? exam.shapeKeys : [exam.shapeKey]
  return shapeKeys.map((shapeKey) => isCoreLessonKey(shapeKey) ? SHAPE_LABELS[shapeKey] : shapeKey).join(', ')
}

function formatMoment(timestamp: number) {
  return new Intl.DateTimeFormat('vi-VN', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp * 1000))
}

function formatDuration(seconds: number) {
  const minutes = Math.round(seconds / 60)
  return `${minutes} phút`
}

function examStatusLabel(exam: StudentExam, now: number) {
  if (exam.submission && exam.submission.resultReleaseState !== 'hidden') return 'Đã có kết quả'
  if (exam.submission) return 'Đã nộp bài'
  if (exam.activeSession) return 'Đang làm'
  if (exam.status === 'open') return now < exam.closeAt ? 'Đang diễn ra' : 'Đã kết thúc'
  if (exam.status === 'scheduled') return 'Sắp diễn ra'
  if (exam.status === 'results_published') return 'Đã công bố'
  return 'Đã kết thúc'
}

function examActionLabel(exam: StudentExam) {
  if (exam.submission) return exam.submission.score === null ? 'Chờ công bố' : `Xem điểm ${exam.submission.score}/${exam.submission.total}`
  if (exam.activeSession) return 'Tiếp tục làm bài'
  if (exam.status === 'open') return 'Vào làm bài'
  if (exam.status === 'scheduled') return `Mở lúc ${formatMoment(exam.openAt)}`
  return 'Bài kiểm tra đã đóng'
}

function ExamList({ payload, onReload }: { payload: ExamPayload; onReload: () => void }) {
  const studentSession = useStudentSession()
  const learnerName = studentSession?.user?.name.trim().split(/\s+/).at(-1) ?? 'em'
  const now = payload.serverNow
  const groups = useMemo(() => ({
    active: payload.exams.filter((exam) => !exam.submission && (exam.status === 'open' || Boolean(exam.activeSession))),
    upcoming: payload.exams.filter((exam) => !exam.submission && exam.status === 'scheduled'),
    completed: payload.exams.filter((exam) => Boolean(exam.submission) || ['closed', 'results_published'].includes(exam.status)),
  }), [payload.exams])

  return (
    <main id="main-content" className="student-exams-page">
      <section className="student-exams-hero">
        <div><span>Bài kiểm tra theo lớp</span><h1>{learnerName}, xem lịch thi của em</h1><p>Bài làm tự lưu trong suốt thời gian thi. Khi đồng hồ về 00:00, hệ thống tự nộp và khóa bài.</p></div>
        <div className="student-exams-hero-time" aria-hidden="true"><i /><strong>{groups.active.length}</strong><span>bài đang mở</span></div>
      </section>

      {groups.active.length > 0 && <ExamGroup title="Cần làm bây giờ" eyebrow="Đang diễn ra" exams={groups.active} now={now} />}
      {groups.upcoming.length > 0 && <ExamGroup title="Lịch sắp tới" eyebrow="Chuẩn bị" exams={groups.upcoming} now={now} />}
      {groups.completed.length > 0 && <ExamGroup title="Bài đã kết thúc" eyebrow="Lịch sử" exams={groups.completed} now={now} />}

      {payload.exams.length === 0 && <section className="student-exams-empty"><span aria-hidden="true">◇</span><h2>Chưa có bài kiểm tra nào</h2><p>Khi giáo viên lên lịch, bài kiểm tra của lớp sẽ xuất hiện tại đây.</p><button type="button" onClick={onReload}>Kiểm tra lại</button></section>}
    </main>
  )
}

function ExamGroup({ title, eyebrow, exams, now }: { title: string; eyebrow: string; exams: StudentExam[]; now: number }) {
  return (
    <section className="student-exam-group">
      <header><div><span>{eyebrow}</span><h2>{title}</h2></div><small>{exams.length} bài</small></header>
      <div className="student-exam-list">
        {exams.map((exam) => {
          const canOpen = !exam.submission && (exam.status === 'open' || Boolean(exam.activeSession))
          const scoreReleased = exam.submission?.score !== null && exam.submission?.score !== undefined
          return <article key={exam.id} className={`${canOpen ? 'is-open' : ''} ${scoreReleased ? 'has-result' : ''}`}>
            <div className="student-exam-glyph"><LessonShapeGlyph lessonKey={isCoreLessonKey(exam.shapeKey) ? exam.shapeKey : 'cube'} /></div>
            <div className="student-exam-copy"><span>{exam.classroomName} · {examStatusLabel(exam, now)}</span><h3>{exam.title}</h3><p>{exam.instructions || 'Đọc kỹ từng câu và kiểm tra lại trước khi nộp bài.'}</p><dl><div><dt>Nội dung</dt><dd>{examContentLabel(exam)}</dd></div><div><dt>Số câu</dt><dd>{exam.questionCount}</dd></div><div><dt>Độ khó</dt><dd>{difficultyLabel(exam.difficulty)}</dd></div><div><dt>Thời gian làm</dt><dd>{formatDuration(exam.durationSeconds)}</dd></div><div><dt>Mở bài</dt><dd>{formatMoment(exam.openAt)}</dd></div><div><dt>Kết thúc</dt><dd>{formatMoment(exam.closeAt)}</dd></div></dl></div>
            {scoreReleased ? <div className="student-exam-score"><strong>{exam.submission!.score}<small>/{exam.submission!.total}</small></strong><span>Điểm đã công bố</span></div> : null}
            {canOpen || scoreReleased ? <a href={`/exams/${exam.id}`}>{examActionLabel(exam)} <span aria-hidden="true">→</span></a> : <span className="student-exam-action-disabled">{examActionLabel(exam)}</span>}
          </article>
        })}
      </div>
    </section>
  )
}

function PublishedExamResult({ exam }: { exam: StudentExam }) {
  const [result, setResult] = useState<PublishedResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function loadResult() {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/student/exams/${exam.id}`, { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tải được kết quả.')
      setResult(data as PublishedResult)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa tải được kết quả.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void loadResult() }, [exam.id])
  if (loading) return <main id="main-content" className="student-exams-loading"><i /><i /><i /></main>
  if (error || !result) return <main id="main-content" className="student-exams-error"><span>Chưa mở được kết quả</span><h1>{exam.title}</h1><p>{error}</p><button type="button" onClick={() => void loadResult()}>Thử lại</button><a href="/exams">← Về danh sách</a></main>
  const percent = result.submission.total > 0 ? Math.round(result.submission.score / result.submission.total * 100) : 0
  return <main id="main-content" className="student-exam-result-page">
    <a href="/exams" className="student-exam-result-back">← Danh sách bài kiểm tra</a>
    <section className="student-exam-result-hero"><div><span>{result.exam.classroomName} · đã công bố</span><h1>{result.exam.title}</h1><p>Em đã hoàn thành bài lúc {formatMoment(result.submission.submittedAt)}.</p></div><div className="student-exam-result-score"><strong>{result.submission.score}<small>/{result.submission.total}</small></strong><span>{percent}% câu đúng</span></div></section>
    {result.detailLevel === 'score_only' ? <section className="student-exam-score-only"><span>Kết quả theo thiết lập của giáo viên</span><h2>Bài kiểm tra này chỉ công bố điểm số.</h2><p>Em có thể quay lại phần Luyện tập để ôn thêm các nội dung trong đề.</p><a href={result.exam.shapeKeys.length === 1 ? `/practice?lesson=${encodeURIComponent(result.exam.shapeKey)}` : '/practice'}>Luyện thêm →</a></section> : <section className="student-exam-review"><header><span>Xem lại bài</span><h2>Đáp án và lời giải</h2><p>Bài làm đã khóa. Phần này giúp em hiểu lại từng câu.</p></header><div>{(result.questions ?? []).map((question, index) => {
      const feedback = result.feedback?.find((item) => item.questionId === question.id)
      const answer = result.submission.answers?.[question.id] || 'Chưa trả lời'
      return <article key={question.id} className={feedback?.correct ? 'is-correct' : 'is-incorrect'}><MathPrompt index={index + 1} text={question.prompt} className="student-exam-review-prompt" /><QuestionAssetFigure assetSpec={question.assetSpec} /><dl><div><dt>Em đã trả lời</dt><dd><MathSpan text={answer} /></dd></div>{feedback?.expectedAnswer && <div><dt>Đáp án đúng</dt><dd><MathSpan text={feedback.expectedAnswer} /></dd></div>}</dl><p>{feedback?.explanation || (feedback?.correct ? 'Em đã chọn đúng.' : 'Xem lại lý thuyết của chủ đề này rồi thử luyện thêm.')}</p></article>
    })}</div></section>}
  </main>
}

export function StudentExamWorkspace({ examId = null }: { examId?: string | null }) {
  const [payload, setPayload] = useState<ExamPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function loadExams() {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/student/exams', { cache: 'no-store' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error ?? 'Chưa tải được lịch bài kiểm tra.')
      setPayload(data as ExamPayload)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Chưa tải được lịch bài kiểm tra.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void loadExams() }, [])

  if (loading) return <main id="main-content" className="student-exams-loading" aria-label="Đang tải bài kiểm tra"><i /><i /><i /></main>
  if (error) return <main id="main-content" className="student-exams-error" role="alert"><span>Chưa mở được Vào thi</span><h1>Hệ thống chưa tải được lịch bài kiểm tra.</h1><p>{error}</p><button type="button" onClick={() => void loadExams()}>Thử lại</button></main>
  if (!payload) return null
  if (!examId) return <ExamList payload={payload} onReload={() => void loadExams()} />

  const exam = payload.exams.find((item) => item.id === examId)
  if (!exam) return <main id="main-content" className="student-exams-error"><span>Không tìm thấy bài thi</span><h1>Bài kiểm tra không thuộc lớp của em.</h1><a href="/exams">← Về danh sách bài kiểm tra</a></main>
  if (!isCoreLessonKey(exam.shapeKey)) return <main id="main-content" className="student-exams-error"><span>Dữ liệu chưa hợp lệ</span><h1>Chủ đề của bài kiểm tra chưa sẵn sàng.</h1><a href="/exams">← Về danh sách</a></main>
  if (exam.submission) return exam.submission.score === null
    ? <main id="main-content" className="student-exam-finished"><span>Đã nộp bài</span><h1>{exam.title}</h1><p>Kết quả sẽ hiển thị sau khi giáo viên công bố.</p><a href="/exams">Về danh sách bài kiểm tra →</a></main>
    : <PublishedExamResult exam={exam} />
  if (exam.status !== 'open' && !exam.activeSession) return <main id="main-content" className="student-exam-finished"><span>{exam.status === 'scheduled' ? 'Chưa đến giờ' : 'Đã kết thúc'}</span><h1>{exam.title}</h1><p>{exam.status === 'scheduled' ? `Bài kiểm tra mở lúc ${formatMoment(exam.openAt)}.` : 'Thời gian tham gia bài kiểm tra đã kết thúc.'}</p><a href="/exams">← Về danh sách</a></main>

  return <main id="main-content" className="student-exam-player-shell"><PracticePanel shape={exam.shapeKey as CoreLessonKey} source="classroom_exam" examId={exam.id} examTitle={exam.title} examInstructions={exam.instructions} onClose={() => window.location.assign('/exams')} onAssessmentSubmitted={loadExams} /></main>
}
