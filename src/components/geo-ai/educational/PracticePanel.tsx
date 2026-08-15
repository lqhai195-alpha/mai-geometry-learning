'use client'

import { useEffect, useMemo, useState } from 'react'
import type { GeometrySpec } from '@/types/geo-ai'
import { getShape } from '@/lib/geo-ai/data'
import type { LessonContent } from '@/lib/geo-ai/data/types'
import type { LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import type { PublicAssessmentQuestion } from '@/modules/assessment/domain/question'
import type { AssessmentQuestion } from '@/modules/assessment/domain/question'
import { buildLessonAssessment } from '@/modules/assessment/domain/lessonQuestions'
import { toPublicQuestions } from '@/modules/assessment/domain/publicQuestion'
import { gradeAssessment } from '@/modules/assessment/domain/grading'
import { selectCuratedLessonAssessment } from '@/modules/assessment/domain/lessonAssessmentRegistry'
import { getCoreLesson } from '@/modules/curriculum/application/getLesson'
import { legacyCurriculumAdapter } from '@/modules/curriculum/infrastructure/legacyCurriculumAdapter'
import {
  parseMatchingAnswer,
  type MatchingPair,
} from '@/lib/geo-ai/practice/matching'
import { RemediationPrompt } from './RemediationPrompt'
import { MathPrompt, MathSpan } from './MathPrompt'
import { MathInput } from './MathInput'
import { useStudentSession } from '@/components/student/StudentChrome'
import { learnerDisplayName } from '@/modules/learning/presentation/learnerFeedback'

type Topic = 'recognition' | 'objects' | 'formulas' | 'matching' | 'custom' | 'self'
type Question = {
  id: string
  type: 'choice' | 'blank' | 'matching'
  topic: Topic
  prompt: string
  options?: string[] | MatchingPair[]
  matching?: PublicAssessmentQuestion['matching']
  hint: string
}

type ServerAssessmentResult = {
  score: number
  total: number
  weakTopics: Topic[]
  feedback: Array<{
    questionId: string
    correct: boolean
    expectedAnswer?: string
    explanation?: string | null
  }>
}

const TOPIC_LABELS: Record<Topic, string> = {
  recognition: 'Dấu hiệu nhận biết',
  objects: 'Đối tượng hình học',
  formulas: 'Công thức',
  matching: 'Ghép cặp',
  custom: 'Kiến thức tổng hợp',
  self: 'Tự đánh giá',
}

const PREVIEW_MODE = process.env.NEXT_PUBLIC_APP_MODE === 'preview'

function practiceResultMessage(result: ServerAssessmentResult, learnerName: string | null): string {
  const subject = learnerName ? `${learnerName}, em` : 'Em'
  const percent = result.total > 0 ? Math.round((result.score / result.total) * 100) : 0
  const weakTopics = result.weakTopics.map((topic) => TOPIC_LABELS[topic] ?? topic).join(', ') || 'các câu em vừa trả lời sai'
  if (result.score === result.total) return `${subject} đã trả lời đúng cả ${result.total} câu và nắm chắc các ý chính của bài.`
  if (percent >= 80) return `${subject} đã làm đúng ${result.score}/${result.total} câu. Hãy xem lại ${weakTopics} để chắc hơn.`
  if (percent >= 60) return `${subject} đã có nền tảng tốt. Phần nên ôn tiếp là ${weakTopics}.`
  return `${subject} đã xác định được phần cần ôn: ${weakTopics}. Hãy bắt đầu từ lời giải của từng câu.`
}

function publicQuestionToUi(question: PublicAssessmentQuestion): Question {
  return {
    ...question,
    topic: question.topic,
    options: question.options,
    matching: question.matching,
    hint: question.hint ?? 'Xem lại bài học rồi thử lại.',
  }
}

const SELF_ASSESSMENT: Question = {
  id: 'self-1',
  type: 'choice',
  topic: 'self',
  prompt: 'Sau bài học này, em tự đánh giá mức hiểu của mình thế nào?',
  options: ['Đã hiểu chắc', 'Hiểu nhưng cần luyện thêm', 'Còn lẫn công thức', 'Cần luyện lại từ đầu'],
  hint: 'Dùng để gợi ý luyện tiếp.',
}

function PracticeQuestionSkeleton() {
  return (
    <div className="practice-question-skeleton" aria-hidden="true">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index}>
          <span />
          <i />
          <section><b /><b /><b /><b /></section>
        </div>
      ))}
    </div>
  )
}

export function PracticePanel({
  shape,
  onClose,
  onAssessmentSubmitted,
  viewerMode = false,
}: {
  shape: GeometrySpec['shape']
  onClose?: () => void
  onAssessmentSubmitted?: () => void | Promise<void>
  viewerMode?: boolean
}) {
  const studentSession = useStudentSession()
  const [user, setUser] = useState<LearningUser | null>(null)
  const [authResolved, setAuthResolved] = useState(false)
  const [questionsLoading, setQuestionsLoading] = useState(true)
  const [assessmentSessionId, setAssessmentSessionId] = useState<string | null>(null)
  const [issuedQuestions, setIssuedQuestions] = useState<Question[] | null>(null)
  const [localQuestions, setLocalQuestions] = useState<AssessmentQuestion[]>([])
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [submitted, setSubmitted] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [selfAssessment, setSelfAssessment] = useState('')
  const [attemptRevision, setAttemptRevision] = useState(0)
  const [saveStatus, setSaveStatus] = useState<string | null>(null)
  const [serverResult, setServerResult] = useState<ServerAssessmentResult | null>(null)
  const [submissionId, setSubmissionId] = useState<string | null>(null)
  const [assignmentId, setAssignmentId] = useState<string | null>(null)
  const [remediationTopic, setRemediationTopic] = useState<string | null>(null)
  const [remediationExercises, setRemediationExercises] = useState<Question[]>([])
  const [remediationAnswers, setRemediationAnswers] = useState<Record<string, string>>({})
  const [remediationSubmitted, setRemediationSubmitted] = useState(false)
  // IDs of questions the student has answered correctly (locked)
  const [remediationCorrectIds, setRemediationCorrectIds] = useState<Set<string>>(new Set())
  const [remediationAttempts, setRemediationAttempts] = useState(0)
  const [remediationSessionId, setRemediationSessionId] = useState<string | null>(null)
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const shapeData = useMemo(() => getShape(shape), [shape])
  const curriculumLesson = useMemo(
    () => getCoreLesson(legacyCurriculumAdapter, shape),
    [shape],
  )
  const lesson = useMemo<LessonContent | undefined>(() => (
    shapeData?.lessonContent ?? (curriculumLesson ? {
      recognition: curriculumLesson.recognition,
      objects: curriculumLesson.objects.map((group) => ({ category: group.label, items: group.items })),
      theorems: [],
      formulas: curriculumLesson.formulas.map((formula) => ({
        title: formula.label,
        description: formula.description,
        latex: formula.latex,
      })),
    } : undefined)
  ), [curriculumLesson, shapeData?.lessonContent])
  const questions = useMemo<Question[]>(() => {
    if ((!PREVIEW_MODE && !viewerMode && user?.role !== 'student') || !issuedQuestions) return []
    return issuedQuestions
  }, [issuedQuestions, user?.role, viewerMode])

  useEffect(() => {
    setAssignmentId(new URLSearchParams(window.location.search).get('assignment'))
  }, [])

  useEffect(() => {
    if (studentSession) {
      setUser(studentSession.user)
      setAuthResolved(studentSession.resolved)
      return
    }

    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => res.ok ? res.json() : { user: null })
      .then((data) => setUser(data.user ?? null))
      .catch(() => setUser(null))
      .finally(() => setAuthResolved(true))

    function onAuthChange(event: Event) {
      setUser((event as CustomEvent<LearningUser | null>).detail ?? null)
      setAuthResolved(true)
    }
    window.addEventListener('learning-auth-change', onAuthChange)
    return () => window.removeEventListener('learning-auth-change', onAuthChange)
  }, [studentSession])

  useEffect(() => {
    setActiveQuestionIndex(0)
  }, [issuedQuestions])

  useEffect(() => {
    if ((!PREVIEW_MODE && !viewerMode) || !lesson) return
    setQuestionsLoading(true)
    setAssessmentSessionId(null)
    const selected = selectCuratedLessonAssessment(shape)
      ?? buildLessonAssessment(shape, lesson)
    setLocalQuestions(selected)
    setIssuedQuestions(toPublicQuestions(selected).map(publicQuestionToUi))
    setSaveStatus(viewerMode
      ? 'Chế độ xem bài: chấm điểm tại máy, không lưu kết quả.'
      : 'Chế độ công khai: kết quả không được lưu.')
    setQuestionsLoading(false)
  }, [attemptRevision, lesson, shape, viewerMode])

  useEffect(() => {
    if (PREVIEW_MODE || viewerMode) return
    if (!authResolved) return
    if (user?.role !== 'student') {
      setAssessmentSessionId(null)
      setIssuedQuestions(null)
      setQuestionsLoading(false)
      return
    }
    let cancelled = false
    setQuestionsLoading(true)
    setAssessmentSessionId(null)
    setSaveStatus('Đang chuẩn bị bộ câu hỏi an toàn...')
    fetch('/api/student/assessment-sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shapeKey: shape,
        source: 'lesson_practice',
        blueprint: 'standard',
        assignmentId,
      }),
    })
      .then(async (res) => ({ ok: res.ok, data: await res.json().catch(() => ({})) }))
      .then(({ ok, data }) => {
        if (cancelled) return
        if (!ok) throw new Error(data.error || 'Không tạo được phiên làm bài.')
        setAssessmentSessionId(data.session.id)
        setIssuedQuestions((data.session.questions as PublicAssessmentQuestion[]).map(publicQuestionToUi))
        setSaveStatus(null)
        setQuestionsLoading(false)
      })
      .catch((error) => {
        if (cancelled) return
        setIssuedQuestions((current) => current ?? [])
        setSaveStatus(error instanceof Error ? error.message : 'Không tạo được phiên làm bài.')
        setQuestionsLoading(false)
      })
    return () => { cancelled = true }
  }, [shape, user?.role, assignmentId, attemptRevision, viewerMode, authResolved])

  const matchingRightOptions = useMemo(() => {
    const result: Record<string, string[]> = {}
    for (const question of questions) {
      if (question.type !== 'matching') continue
      if (question.matching) {
        result[question.id] = question.matching.choices
        continue
      }
      if (!Array.isArray(question.options)) continue
      const pairs = question.options as MatchingPair[]
      result[question.id] = [...pairs.map((pair) => pair.right)].sort((a, b) => {
        const seed = question.id.length + question.prompt.length
        return ((a.charCodeAt(0) + seed) % 7) - ((b.charCodeAt(0) + seed) % 7)
      })
    }
    return result
  }, [questions])

  if (!lesson) {
    return <div className="p-6 text-sm text-slate-400">Chưa có nội dung bài tập cho hình này.</div>
  }

  function isQuestionAnswered(question: Question): boolean {
    if (question.type !== 'matching') return Boolean(answers[question.id]?.trim())
    const current = parseMatchingAnswer(answers[question.id])
    if (question.matching) return question.matching.left.every((left) => current[left]?.trim())
    if (!Array.isArray(question.options)) return false
    return (question.options as MatchingPair[]).every((pair) => current[pair.left]?.trim())
  }
  const allAnswered = questions.every(isQuestionAnswered)
  const unansweredCount = questions.filter((question) => !isQuestionAnswered(question)).length
  const activeQuestion = questions[activeQuestionIndex]
  const activeQuestionAnswered = activeQuestion ? Boolean(isQuestionAnswered(activeQuestion)) : false
  const matchingLeftItems = (question: Question) => question.matching?.left
    ?? (Array.isArray(question.options) ? (question.options as MatchingPair[]).map((pair) => pair.left) : [])

  async function submit() {
    if (submitting) return
    setSubmitting(true)
    setSubmitted(true)
    setShowResults(false)
    setSaveStatus(null)
    setServerResult(null)
    setSubmissionId(null)
    try {
      if (PREVIEW_MODE || viewerMode) {
        const result = gradeAssessment(localQuestions, answers)
        setServerResult(result)
        setSaveStatus(viewerMode
          ? `Kết quả ${result.score}/${result.total}; không lưu vào hồ sơ học sinh.`
          : `Kết quả ${result.score}/${result.total}; dữ liệu không được lưu.`)
        return
      }
      if (user?.role !== 'student') {
        setSaveStatus(user ? 'Giáo viên và quản trị viên xem bài nhưng không lưu kết quả.' : 'Đăng nhập tài khoản học sinh để lưu kết quả.')
        return
      }
      if (!assessmentSessionId) {
        setSaveStatus('Phiên làm bài chưa sẵn sàng. Hãy thử lại sau ít giây.')
        return
      }
      const res = await fetch('/api/student/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: assessmentSessionId,
          answers,
          selfAssessment: selfAssessment || null,
        }),
      })
      if (!res.ok) {
        setSaveStatus('Chưa lưu được kết quả.')
        return
      }
      const data = await res.json()
      setServerResult(data.result)
      setSubmissionId(data.submissionId)
      setSaveStatus(`Đã lưu kết quả ${data.result.score}/${data.result.total} do hệ thống chấm.`)
      await onAssessmentSubmitted?.()
    } catch {
      setSaveStatus('Kết nối bị gián đoạn. Hãy nộp bài lại.')
    } finally {
      setSubmitting(false)
    }
  }

  async function fetchRemediationExercises(topic: string, excludeIds: string[] = []) {
    try {
      const res = await fetch('/api/student/assessment-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shapeKey: shape,
          source: 'remediation',
          remediationTopic: topic,
          excludeQuestionIds: excludeIds,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        setRemediationSessionId(data.session.id)
        const exercises = (data.session.questions as PublicAssessmentQuestion[]).map(publicQuestionToUi)
        setRemediationExercises(exercises)
      }
    } catch (error) {
      console.error('Failed to fetch remediation exercises:', error)
    }
  }

  async function startRemediation(topic: string) {
    setRemediationTopic(topic)
    setRemediationAnswers({})
    setRemediationSubmitted(false)
    setRemediationCorrectIds(new Set())
    setRemediationAttempts(0)
    setRemediationSessionId(null)
    await fetchRemediationExercises(topic)
  }

  async function submitRemediation() {
    setRemediationSubmitted(true)
    const attempt = remediationAttempts + 1
    setRemediationAttempts(attempt)

    if (user?.role === 'student' && remediationSessionId) {
      const res = await fetch('/api/student/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: remediationSessionId,
          answers: remediationAnswers,
          selfAssessment: null,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        const correctIds = data.result.feedback
          .filter((item: { correct: boolean }) => item.correct)
          .map((item: { questionId: string }) => item.questionId)
        setRemediationCorrectIds(new Set(correctIds))
        setRemediationSessionId(null)
      }
    }
  }

  function closeRemediation() {
    setRemediationTopic(null)
    setRemediationExercises([])
    setRemediationAnswers({})
    setRemediationSubmitted(false)
    setRemediationCorrectIds(new Set())
    setRemediationAttempts(0)
    setRemediationSessionId(null)
  }

  function setAnswer(id: string, value: string) {
    setAnswers((prev) => ({ ...prev, [id]: value }))
    setSubmitted(false)
    setSaveStatus(null)
    setServerResult(null)
    setSubmissionId(null)
    setSelfAssessment('')
    setShowResults(false)
  }

  function setMatchingAnswer(questionId: string, left: string, right: string) {
    const current = parseMatchingAnswer(answers[questionId])
    setAnswer(questionId, JSON.stringify({ ...current, [left]: right }))
  }

  function startNewAttempt() {
    setAnswers({})
    setSubmitted(false)
    setShowResults(false)
    setSaveStatus(null)
    setServerResult(null)
    setAssessmentSessionId(null)
    setQuestionsLoading(true)
    setActiveQuestionIndex(0)
    setAttemptRevision((value) => value + 1)
  }

  // ── Remediation inline view ───────────────────────────────────────────────
  if (remediationTopic && remediationExercises.length > 0) {
    const allCorrect = remediationSubmitted
      && remediationExercises.every((q) => remediationCorrectIds.has(q.id))

    // Only require answers for questions not yet locked as correct
    const allRemainingAnswered = remediationExercises
      .filter((q) => !(remediationSubmitted && remediationCorrectIds.has(q.id)))
      .every((q) => remediationAnswers[q.id]?.trim())

    return (
      <div className="h-full overflow-y-auto bg-slate-50 p-5 text-slate-800">
        <div className="mx-auto max-w-3xl">
          {/* Header */}
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-600">Rèn luyện</p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">
                {TOPIC_LABELS[remediationTopic as Topic] ?? remediationTopic}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {allCorrect
                  ? '🎉 Bạn đã trả lời đúng tất cả câu hỏi!'
                  : remediationAttempts > 0
                  ? `Lần thử ${remediationAttempts} — Sửa lại các câu sai bên dưới.`
                  : 'Ôn tập và củng cố kiến thức còn yếu.'}
              </p>
            </div>
            <button
              type="button"
              onClick={closeRemediation}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
            >
              ← Quay lại
            </button>
          </div>

          {/* Progress bar */}
          {remediationExercises.length > 0 && (
            <div className="mb-4">
              <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                <span>Tiến độ</span>
                <span>{remediationCorrectIds.size}/{remediationExercises.length} câu đúng</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200">
                <div
                  className="h-2 rounded-full bg-emerald-500 transition-all duration-500"
                  style={{ width: `${(remediationCorrectIds.size / remediationExercises.length) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Celebration banner when all correct */}
          {allCorrect && (
            <div className="mb-4 rounded-2xl border border-emerald-250 bg-emerald-50 p-4 text-center">
              <p className="text-2xl">🎉</p>
              <p className="mt-1 font-bold text-emerald-800">Xuất sắc! Bạn đã trả lời đúng tất cả!</p>
              <p className="mt-1 text-sm text-emerald-600">
                Hoàn thành sau {remediationAttempts} lần thử.
              </p>
            </div>
          )}

          {/* Questions */}
          <div className="space-y-3">
            {remediationExercises.map((question, index) => {
              const isLocked = remediationSubmitted && remediationCorrectIds.has(question.id)
              const wasSubmitted = remediationSubmitted
              const currentAnswer = remediationAnswers[question.id] || ''

              return (
                <div
                  key={question.id}
                  className={`rounded-2xl border p-4 transition-colors ${
                    isLocked
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : 'border-amber-200 bg-amber-50/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      {isLocked && <span className="mr-2 text-emerald-400">✓</span>}
                      <MathPrompt index={index + 1} text={question.prompt} className="font-medium leading-relaxed" />
                    </div>
                    {question.type !== 'choice' && (
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 border border-slate-200">
                        {question.type === 'matching' ? 'Ghép cặp' : 'Điền ô'}
                      </span>
                    )}
                  </div>

                  {/* Choice */}
                  {question.type === 'choice' && Array.isArray(question.options) && (
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {(question.options as string[]).map((option) => (
                        <label
                          key={option}
                          className={`rounded-xl border px-3 py-2 text-sm transition ${
                            isLocked
                              ? currentAnswer === option
                                ? 'cursor-default border-emerald-50 bg-emerald-50 text-emerald-800'
                                : 'cursor-default border-slate-200 bg-slate-50 text-slate-400'
                              : remediationAnswers[question.id] === option
                              ? 'cursor-pointer border-amber-500 bg-amber-50 text-amber-800'
                              : 'cursor-pointer border-slate-200 bg-white text-slate-700 hover:border-slate-350 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="radio"
                            name={question.id}
                            value={option}
                            checked={remediationAnswers[question.id] === option}
                            onChange={(e) =>
                              !isLocked &&
                              setRemediationAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))
                            }
                            disabled={isLocked}
                            className="mr-2 accent-amber-500"
                          />
                          <MathSpan text={option} />
                        </label>
                      ))}
                    </div>
                  )}

                  {question.type === 'matching' && (
                    <div className="mt-3 space-y-2">
                      {matchingLeftItems(question).map((left) => {
                        const current = parseMatchingAnswer(remediationAnswers[question.id])
                        return (
                          <div key={left} className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-[1fr_1.2fr] sm:items-center">
                            <span className="text-sm font-medium text-slate-800">{left}</span>
                            <select
                              value={current[left] ?? ''}
                              disabled={isLocked}
                              onChange={(event) => {
                                if (isLocked) return
                                setRemediationAnswers((prev) => ({
                                  ...prev,
                                  [question.id]: JSON.stringify({ ...current, [left]: event.target.value }),
                                }))
                              }}
                              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-amber-500 disabled:bg-slate-100"
                            >
                              <option value="">Chọn đáp án...</option>
                              {(question.matching?.choices ?? matchingRightOptions[question.id] ?? []).map((right) => (
                                <option key={right} value={right}>{right}</option>
                              ))}
                            </select>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* Blank — MathLive input */}
                  {question.type === 'blank' && (
                    <div className="mt-3">
                      {isLocked ? (
                        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                          {currentAnswer || '—'}
                        </div>
                      ) : (
                        <MathInput
                          value={currentAnswer}
                          onChange={(latex) =>
                            setRemediationAnswers((prev) => ({ ...prev, [question.id]: latex }))
                          }
                          placeholder="Nhập công thức toán học…"
                          showPreview={true}
                          compact={true}
                        />
                      )}
                    </div>
                  )}

                  {/* Feedback after submit */}
                  {wasSubmitted && !isLocked && (
                    <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                      ✗ Chưa đúng. Hãy thử lại!
                      {question.hint && <p className="mt-1 text-xs opacity-80">{question.hint}</p>}
                    </div>
                  )}

                  {isLocked && (
                    <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                      ✓ Đúng rồi!
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Actions */}
          <div className="mt-4 flex gap-2">
            {allCorrect ? (
              <button
                type="button"
                onClick={closeRemediation}
                className="flex-1 rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white hover:bg-emerald-700"
              >
                🎉 Hoàn thành — Quay lại bài tập
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={remediationSessionId ? !allRemainingAnswered : remediationAttempts === 0}
                  onClick={async () => {
                    if (remediationAttempts > 0 && remediationTopic && !remediationSessionId) {
                      setRemediationAnswers({})
                      setRemediationSubmitted(false)
                      setRemediationCorrectIds(new Set())
                      await fetchRemediationExercises(remediationTopic)
                      return
                    }
                    await submitRemediation()
                  }}
                  className="flex-1 rounded-xl bg-amber-500 px-4 py-3 font-semibold text-white hover:bg-amber-600 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
                >
                  {remediationAttempts === 0 ? 'Chấm điểm' : remediationSessionId ? 'Chấm lượt mới' : 'Tạo lượt luyện mới'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!remediationTopic) return
                    // Full reset — new questions, no exclusions
                    setRemediationAnswers({})
                    setRemediationSubmitted(false)
                    setRemediationCorrectIds(new Set())
                    setRemediationAttempts(0)
                    await fetchRemediationExercises(remediationTopic)
                  }}
                  className="rounded-xl border border-slate-700 px-4 py-3 font-medium text-slate-300 hover:bg-slate-800"
                >
                  🔄 Đổi câu hỏi khác
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  // ── Main practice view ────────────────────────────────────────────────────
  const mobileResultMode = Boolean(submitted && serverResult && !showResults)
  const practiceLearnerName = user?.role === 'student' ? learnerDisplayName(user.name) : null

  return (
    <div className={`practice-root h-full overflow-y-auto bg-slate-50 p-5 text-slate-800 ${mobileResultMode ? 'is-result-mode' : ''} ${showResults ? 'is-review-mode' : ''}`}>
      <div className="mx-auto max-w-3xl">
        <div className="practice-heading mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">Luyện tập · 10 câu</p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">{shapeData?.nameVi ?? curriculumLesson?.title ?? shape}</h2>
            <p className="mt-1 text-sm text-slate-550">Làm bài, chấm điểm và xem phần kiến thức cần luyện tiếp.</p>
          </div>
          {onClose && (
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100">
              Đóng
            </button>
          )}
        </div>

        <div className="practice-mobile-progress" aria-live="polite">
          <div><span>{mobileResultMode ? 'Hoàn thành' : `Câu ${Math.min(activeQuestionIndex + 1, questions.length || 1)} / ${questions.length || 10}`}</span><b>{mobileResultMode ? 'Kết quả luyện tập' : TOPIC_LABELS[activeQuestion?.topic ?? 'custom']}</b></div>
          {!mobileResultMode && <span><i style={{ width: `${questions.length > 0 ? ((activeQuestionIndex + 1) / questions.length) * 100 : 0}%` }} /></span>}
        </div>

        {!mobileResultMode && (
          <nav className="practice-mobile-question-map" aria-label="Chuyển nhanh giữa 10 câu hỏi">
            {questions.map((question, index) => (
              <button
                key={question.id}
                type="button"
                className={index === activeQuestionIndex ? 'is-current' : isQuestionAnswered(question) ? 'is-answered' : ''}
                aria-current={index === activeQuestionIndex ? 'step' : undefined}
                aria-label={`Câu ${index + 1}${isQuestionAnswered(question) ? ', đã trả lời' : ', chưa trả lời'}`}
                onClick={() => setActiveQuestionIndex(index)}
              >
                {index + 1}
              </button>
            ))}
          </nav>
        )}

        <div className="practice-question-list" aria-busy={questionsLoading}>
          {questionsLoading && questions.length === 0 && <PracticeQuestionSkeleton />}
          {!questionsLoading && questions.length === 0 && (
            <div className="practice-question-empty" role="status">
              <b>Chưa mở được bộ câu hỏi.</b>
              <p>Hãy đóng phần luyện tập rồi mở lại sau ít giây.</p>
            </div>
          )}
          {questions.map((question, index) => {
            const value = answers[question.id] ?? ''
            const serverFeedback = serverResult?.feedback.find((item) => item.questionId === question.id)
            const result = serverFeedback
            const expectedAnswer = serverFeedback?.expectedAnswer
            return (
              <div key={question.id} className={`practice-question-card rounded-2xl border border-slate-200 bg-white p-4 ${index === activeQuestionIndex ? 'is-current' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <MathPrompt index={index + 1} text={question.prompt} className="font-medium leading-relaxed" />
                  </div>
                  {question.type !== 'choice' && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 border border-slate-200">
                      {question.type === 'matching' ? 'Ghép cặp' : 'Điền ô'}
                    </span>
                  )}
                </div>

                {question.type === 'matching' ? (
                  <div className="mt-3 space-y-2">
                    {matchingLeftItems(question).map((left) => {
                      const current = parseMatchingAnswer(answers[question.id])
                      return (
                        <div key={left} className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-[1fr_1.2fr] sm:items-center">
                          <span className="text-sm font-medium text-slate-800">{left}</span>
                          <select
                            value={current[left] ?? ''}
                            onChange={(event) => setMatchingAnswer(question.id, left, event.target.value)}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500"
                          >
                            <option value="">Chọn đáp án...</option>
                            {(matchingRightOptions[question.id] ?? []).map((right) => (
                              <option key={right} value={right}>{right}</option>
                            ))}
                          </select>
                        </div>
                      )
                    })}
                  </div>
                ) : question.type === 'choice' && question.options ? (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {(question.options as string[]).map((option) => (
                      <label key={option} className={`cursor-pointer rounded-xl border px-3 py-2 text-sm transition ${value === option ? 'border-indigo-500 bg-indigo-50 text-indigo-750 font-medium' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-350 hover:bg-slate-50'}`}>
                        <input type="radio" name={question.id} value={option} checked={value === option} onChange={(event) => setAnswer(question.id, event.target.value)} className="mr-2 accent-indigo-500" />
                        <MathSpan text={option} />
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="mt-3">
                    <MathInput
                      value={value}
                      onChange={(latex) => setAnswer(question.id, latex)}
                      placeholder="Nhập công thức toán học…"
                      showPreview={true}
                      compact={true}
                    />
                  </div>
                )}

                {showResults && submitted && result && (user?.role !== 'student' || serverResult) && (
                  <div className={`practice-feedback mt-3 rounded-xl px-3 py-2 text-sm ${result.correct ? 'is-correct' : 'is-incorrect'}`}>
                    <b>{result.correct ? 'Đúng rồi.' : 'Cần xem lại.'}</b>
                    {question.type !== 'matching' && <p className="mt-1">Đáp án đúng: <b>{expectedAnswer}</b>.</p>}
                    {serverFeedback?.explanation && <p className="mt-1">{serverFeedback.explanation}</p>}
                    {!result.correct && !serverFeedback?.explanation && <p className="mt-1">{question.hint}</p>}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div className="practice-desktop-actions mt-4 flex gap-2">
          <button type="button" disabled={!allAnswered || submitting} onClick={submit} className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400">
            {submitting ? 'Đang chấm...' : 'Nộp bài'}
          </button>
          <button type="button" onClick={startNewAttempt} className="rounded-xl border border-slate-200 bg-white px-4 py-3 font-medium text-slate-700 hover:bg-slate-50">
            Làm lượt mới
          </button>
        </div>

        {saveStatus && <p className="mt-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-750 shadow-sm">{saveStatus}</p>}

        {submitted && serverResult && (
          <div className="practice-result-card mt-4 rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4">
            <p className="font-semibold text-slate-900">{practiceLearnerName ? `Kết quả của ${practiceLearnerName}` : 'Kết quả của em'}: {serverResult.score}/{serverResult.total} câu đúng ({Math.round((serverResult.score / serverResult.total) * 100)}%)</p>
            <p className={`mt-1 text-sm ${serverResult.weakTopics.length === 0 ? 'text-emerald-800' : 'text-amber-800'}`}>
              {practiceResultMessage(serverResult, practiceLearnerName)}
            </p>
            <button type="button" onClick={() => { setActiveQuestionIndex(0); setShowResults((value) => !value) }} className="mt-3 rounded-xl border border-indigo-300 bg-white px-3 py-2 text-sm font-semibold text-indigo-800">
              {showResults ? 'Trở lại tổng kết' : 'Xem vì sao từng câu đúng hoặc sai'}
            </button>
          </div>
        )}

        {submitted && serverResult && (
          <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4" aria-labelledby="self-assessment-title">
            <p id="self-assessment-title" className="font-semibold text-slate-900">{practiceLearnerName ? `${practiceLearnerName}, sau khi xem kết quả em thấy thế nào?` : 'Sau khi xem kết quả, em tự đánh giá thế nào?'}</p>
            <p className="mt-1 text-sm text-slate-550">Phần này không tính vào 10 câu và không làm thay đổi điểm.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {(SELF_ASSESSMENT.options as string[]).map((option) => (
                <label key={option} className={`cursor-pointer rounded-xl border px-3 py-2 text-sm transition ${selfAssessment === option ? 'border-indigo-500 bg-indigo-50 text-indigo-750 font-medium' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-350 hover:bg-slate-50'}`}>
                  <input
                    type="radio"
                    name="post-result-self-assessment"
                    value={option}
                    checked={selfAssessment === option}
                    onChange={async (event) => {
                      const value = event.target.value
                      setSelfAssessment(value)
                      if (PREVIEW_MODE || !submissionId) return
                      const response = await fetch(`/api/student/submissions/${submissionId}/self-assessment`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ selfAssessment: value }),
                      })
                      setSaveStatus(response.ok ? 'Đã lưu phần tự đánh giá.' : 'Chưa lưu được phần tự đánh giá.')
                    }}
                    className="mr-2 accent-indigo-500"
                  />
                  {option}
                </label>
              ))}
            </div>
          </section>
        )}

        {/* Remediation Prompt - Show after submission if there are weak topics */}
        {submitted && serverResult && serverResult.weakTopics.length > 0 && !viewerMode && (
          <RemediationPrompt
            weakTopics={serverResult.weakTopics}
            shapeKey={shape}
            onStartRemediation={startRemediation}
          />
        )}

        <div className="practice-mobile-actionbar">
          {submitted && serverResult && showResults ? (
            <>
              <button type="button" className="is-secondary" disabled={activeQuestionIndex === 0} onClick={() => setActiveQuestionIndex((index) => Math.max(0, index - 1))}>Câu trước</button>
              <button type="button" onClick={() => {
                if (activeQuestionIndex >= questions.length - 1) setShowResults(false)
                else setActiveQuestionIndex((index) => index + 1)
              }}>{activeQuestionIndex >= questions.length - 1 ? 'Về kết quả' : 'Câu tiếp theo'} <span aria-hidden="true">→</span></button>
            </>
          ) : (
            <>
              <button type="button" className="is-secondary" disabled={activeQuestionIndex === 0 || submitting} onClick={() => setActiveQuestionIndex((index) => Math.max(0, index - 1))}>Câu trước</button>
              <button
                type="button"
                disabled={!activeQuestionAnswered || questionsLoading || submitting}
                onClick={() => {
                  if (activeQuestionIndex < questions.length - 1) {
                    setActiveQuestionIndex((index) => index + 1)
                    return
                  }
                  if (!allAnswered) {
                    const firstMissingIndex = questions.findIndex((question) => !isQuestionAnswered(question))
                    if (firstMissingIndex >= 0) setActiveQuestionIndex(firstMissingIndex)
                    return
                  }
                  void submit()
                }}
              >
                {submitting
                  ? 'Đang chấm...'
                  : activeQuestionIndex < questions.length - 1
                    ? 'Câu tiếp theo'
                    : unansweredCount > 0
                      ? `Còn ${unansweredCount} câu`
                      : 'Nộp bài'} <span aria-hidden="true">→</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
