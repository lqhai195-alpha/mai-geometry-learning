'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import type { GeometrySpec } from '@/types/geo-ai'
import { getShape } from '@/lib/geo-ai/data'
import type { LessonContent } from '@/lib/geo-ai/data/types'
import type { LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import type { ExerciseSource, PracticeTopicCode, PublicAssessmentQuestion, QuestionDifficulty, TeacherQuestionCategory, TeacherQuestionLevel } from '@/modules/assessment/domain/question'
import type { AssessmentQuestion } from '@/modules/assessment/domain/question'
import { LESSON_PRACTICE_DURATION_SECONDS } from '@/modules/assessment/domain/practiceTime'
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
import { QuestionAssetFigure } from '@/components/assessment/QuestionAssetFigure'

type Topic = 'recognition' | 'objects' | 'formulas' | 'matching' | 'custom' | 'self'
type PracticeStage = 'answering' | 'submitting' | 'summary' | 'submitted-answers' | 'review' | 'remediation' | 'result-pending'
type Question = {
  id: string
  type: 'choice' | 'choice_blank' | 'blank' | 'matching'
  topic: Topic
  prompt: string
  options?: string[] | MatchingPair[]
  matching?: PublicAssessmentQuestion['matching']
  assetSpec?: Record<string, unknown> | null
  hint: string
}

type ServerAssessmentResult = {
  score: number
  total: number
  weakTopics: Topic[]
  weakPracticeTopics?: PracticeTopicCode[]
  weakTeacherCategories?: Array<'elements' | 'surface_area' | 'volume'>
  weakTeacherLevels?: Array<'nhận biết' | 'thông hiểu' | 'vận dụng'>
  feedback: Array<{
    questionId: string
    correct: boolean
    expectedAnswer?: string
    explanation?: string | null
    misconceptionCode?: string | null
    feedbackMessage?: string | null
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

const PRACTICE_TOPIC_LABELS: Record<PracticeTopicCode, string> = {
  fundamentals: 'kiến thức cơ bản', structure: 'cấu tạo và quan hệ', spatial: 'hình dung không gian', formula: 'công thức',
  direct_calculation: 'tính trực tiếp', inverse_calculation: 'tính ngược', units_estimation: 'đơn vị và ước lượng',
  real_world: 'vận dụng thực tế', reasoning: 'so sánh và suy luận',
}
const TEACHER_CATEGORY_LABELS = { elements: 'yếu tố cơ bản', surface_area: 'diện tích', volume: 'thể tích' }

const PREVIEW_MODE = process.env.NEXT_PUBLIC_APP_MODE === 'preview'

function practiceResultMessage(result: ServerAssessmentResult, learnerName: string | null): string {
  const subject = learnerName ? `${learnerName}, em` : 'Em'
  const percent = result.total > 0 ? Math.round((result.score / result.total) * 100) : 0
  const weakTopics = result.weakTeacherCategories?.length
    ? result.weakTeacherCategories.map((category) => TEACHER_CATEGORY_LABELS[category]).join(', ')
    : result.weakPracticeTopics?.length
    ? result.weakPracticeTopics.map((topic) => PRACTICE_TOPIC_LABELS[topic]).join(', ')
    : result.weakTopics.map((topic) => TOPIC_LABELS[topic] ?? topic).join(', ') || 'các câu em vừa trả lời sai'
  if (result.score === result.total) return `${subject} đã trả lời đúng cả ${result.total} câu và nắm chắc các ý chính của bài.`
  if (percent >= 80) return `${subject} đã làm đúng ${result.score}/${result.total} câu. Hãy xem lại ${weakTopics} để chắc hơn.`
  if (percent >= 60) return `${subject} đã có nền tảng tốt. Phần nên ôn tiếp là ${weakTopics}.`
  return `${subject} đã xác định được phần cần ôn: ${weakTopics}. Hãy bắt đầu từ lời giải của từng câu.`
}

function formatExamCountdown(seconds: number | null) {
  if (seconds === null) return '--:--'
  const minutes = Math.floor(seconds / 60)
  const remainder = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`
}

function publicQuestionToUi(question: PublicAssessmentQuestion): Question {
  return {
    ...question,
    topic: question.topic,
    options: question.options,
    matching: question.matching,
    assetSpec: question.assetSpec,
    hint: question.hint ?? 'Xem lại bài học rồi thử lại.',
  }
}

function isChoiceQuestion(question: Pick<Question, 'type'>) {
  return question.type === 'choice' || question.type === 'choice_blank'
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
  source = 'lesson_practice',
  examId,
  examTitle,
  examInstructions,
  practiceTopicCode,
  practiceDifficulty,
  teacherLevel,
  teacherCategory,
}: {
  shape: GeometrySpec['shape']
  onClose?: () => void
  onAssessmentSubmitted?: () => void | Promise<void>
  viewerMode?: boolean
  source?: Extract<ExerciseSource, 'lesson_practice' | 'self_practice' | 'classroom_exam'>
  examId?: string
  examTitle?: string
  examInstructions?: string | null
  practiceTopicCode?: PracticeTopicCode
  practiceDifficulty?: QuestionDifficulty
  teacherLevel?: TeacherQuestionLevel
  teacherCategory?: TeacherQuestionCategory
}) {
  const studentSession = useStudentSession()
  const [user, setUser] = useState<LearningUser | null>(null)
  const [authResolved, setAuthResolved] = useState(false)
  const [questionsLoading, setQuestionsLoading] = useState(true)
  const [assessmentSessionId, setAssessmentSessionId] = useState<string | null>(null)
  const [draftHydrated, setDraftHydrated] = useState(false)
  const [issuedQuestions, setIssuedQuestions] = useState<Question[] | null>(null)
  const [localQuestions, setLocalQuestions] = useState<AssessmentQuestion[]>([])
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [stage, setStage] = useState<PracticeStage>('answering')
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
  const [remediationLoading, setRemediationLoading] = useState(false)
  const [remediationError, setRemediationError] = useState<string | null>(null)
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0)
  const [examDeadlineAt, setExamDeadlineAt] = useState<number | null>(null)
  const [examSecondsLeft, setExamSecondsLeft] = useState<number | null>(null)
  const [lessonDeadlineAt, setLessonDeadlineAt] = useState<number | null>(null)
  const [lessonSecondsLeft, setLessonSecondsLeft] = useState<number | null>(null)
  const [serverClockOffsetMs, setServerClockOffsetMs] = useState(0)
  const [confirmExamSubmit, setConfirmExamSubmit] = useState(false)
  const scrollRootRef = useRef<HTMLDivElement>(null)
  const stagePanelRef = useRef<HTMLDivElement>(null)
  const previousStageRef = useRef<PracticeStage | null>(null)
  const draftRevisionRef = useRef(0)
  const examFinalizingRef = useRef(false)
  const lessonFinalizingRef = useRef(false)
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
    if (previousStageRef.current === stage) return
    previousStageRef.current = stage
    window.scrollTo({ top: 0, behavior: 'auto' })
    scrollRootRef.current?.scrollTo({ top: 0, behavior: 'auto' })
    requestAnimationFrame(() => stagePanelRef.current?.focus({ preventScroll: true }))
  }, [stage])

  useEffect(() => {
    if ((!PREVIEW_MODE && !viewerMode) || !lesson) return
    const previewLesson = lesson
    let cancelled = false
    setQuestionsLoading(true)
    setAssessmentSessionId(null)
    setDraftHydrated(false)
    setIssuedQuestions(null)

    async function loadPreviewQuestions() {
      try {
        if (viewerMode && !PREVIEW_MODE) {
          const response = await fetch(`/api/staff/assessment-preview?shapeKey=${encodeURIComponent(shape)}`, {
            cache: 'no-store',
          })
          const data = await response.json().catch(() => ({}))
          if (!response.ok) throw new Error(data.error || 'Chưa tải được bộ câu hỏi xem trước.')
          if (cancelled) return
          setLocalQuestions(data.questions as AssessmentQuestion[])
          setIssuedQuestions((data.publicQuestions as PublicAssessmentQuestion[]).map(publicQuestionToUi))
          if (source === 'lesson_practice') setLessonDeadlineAt(Math.floor(Date.now() / 1000) + LESSON_PRACTICE_DURATION_SECONDS)
          setSaveStatus('Chế độ xem bài: nội dung giống học sinh, kết quả không lưu.')
          return
        }

        const selected = selectCuratedLessonAssessment(shape)
          ?? buildLessonAssessment(shape, previewLesson)
        if (cancelled) return
        setLocalQuestions(selected)
        setIssuedQuestions(toPublicQuestions(selected).map(publicQuestionToUi))
        if (source === 'lesson_practice') setLessonDeadlineAt(Math.floor(Date.now() / 1000) + LESSON_PRACTICE_DURATION_SECONDS)
        setSaveStatus('Chế độ công khai: kết quả không được lưu.')
      } catch (error) {
        if (cancelled) return
        setLocalQuestions([])
        setIssuedQuestions([])
        setSaveStatus(error instanceof Error ? error.message : 'Chưa tải được bộ câu hỏi xem trước.')
      } finally {
        if (!cancelled) setQuestionsLoading(false)
      }
    }

    void loadPreviewQuestions()
    return () => { cancelled = true }
  }, [attemptRevision, lesson, shape, source, viewerMode])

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
    setDraftHydrated(false)
    setSaveStatus('Đang chuẩn bị bộ câu hỏi an toàn...')
    if (source === 'classroom_exam' && !examId) {
      setIssuedQuestions([])
      setSaveStatus('Thiếu thông tin bài kiểm tra.')
      setQuestionsLoading(false)
      return
    }
    const endpoint = source === 'classroom_exam'
      ? `/api/student/exams/${examId}/start`
      : '/api/student/assessment-sessions'
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: source === 'classroom_exam' ? undefined : JSON.stringify({
          shapeKey: shape,
          source,
          blueprint: source === 'self_practice' ? 'self-practice-standard-10-v1' : 'standard',
          practiceTopicCode: source === 'self_practice' ? practiceTopicCode : undefined,
          difficulty: source === 'self_practice' ? practiceDifficulty : undefined,
          teacherLevel: source === 'self_practice' ? teacherLevel : undefined,
          teacherCategory: source === 'self_practice' ? teacherCategory : undefined,
          assignmentId: source === 'lesson_practice' ? assignmentId : null,
        }),
    })
      .then(async (res) => ({ ok: res.ok, data: await res.json().catch(() => ({})) }))
      .then(({ ok, data }) => {
        if (cancelled) return
        if (!ok) throw new Error(data.error || 'Không tạo được phiên làm bài.')
        setAssessmentSessionId(data.session.id)
        setIssuedQuestions((data.session.questions as PublicAssessmentQuestion[]).map(publicQuestionToUi))
        setAnswers(data.session.draft?.answers ?? {})
        if (source === 'lesson_practice' || source === 'classroom_exam') {
          const serverNow = Number(data.serverNow)
          const deadlineAt = Number(data.session.deadlineAt)
          setServerClockOffsetMs(Number.isFinite(serverNow) ? serverNow * 1000 - Date.now() : 0)
          if (source === 'lesson_practice') setLessonDeadlineAt(Number.isFinite(deadlineAt) ? deadlineAt : null)
          else setExamDeadlineAt(Number.isFinite(deadlineAt) ? deadlineAt : null)
        }
        draftRevisionRef.current = data.session.draft?.revision ?? 0
        const currentQuestionId = data.session.draft?.currentQuestionId as string | null | undefined
        if (currentQuestionId) {
          const currentIndex = (data.session.questions as PublicAssessmentQuestion[])
            .findIndex((question) => question.id === currentQuestionId)
          if (currentIndex >= 0) requestAnimationFrame(() => setActiveQuestionIndex(currentIndex))
        }
        setDraftHydrated(true)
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
  }, [shape, user?.role, assignmentId, attemptRevision, viewerMode, authResolved, source, examId, practiceTopicCode, practiceDifficulty, teacherLevel, teacherCategory])

  useEffect(() => {
    if (PREVIEW_MODE || viewerMode || user?.role !== 'student' || !assessmentSessionId || !draftHydrated || stage !== 'answering') return
    const currentQuestionId = questions[activeQuestionIndex]?.id ?? null
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/student/assessment-sessions/${assessmentSessionId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answers, currentQuestionId, revision: draftRevisionRef.current }),
        })
        const data = await response.json().catch(() => ({}))
        if (response.status === 409) {
          setSaveStatus('Lượt này vừa được mở ở thiết bị khác. Hãy tải lại để lấy bản mới nhất.')
          return
        }
        if (!response.ok) throw new Error(data.error || 'Chưa lưu được bài đang làm.')
        draftRevisionRef.current = data.revision
      } catch {
        setSaveStatus('Kết nối chưa ổn định. Câu trả lời vẫn còn trên màn hình và sẽ được lưu lại.')
      }
    }, source === 'classroom_exam' || source === 'lesson_practice' ? 180 : 800)
    return () => window.clearTimeout(timer)
  }, [activeQuestionIndex, answers, assessmentSessionId, draftHydrated, questions, source, stage, user?.role, viewerMode])

  useEffect(() => {
    if (source !== 'classroom_exam' || !examDeadlineAt || !assessmentSessionId) return
    function updateCountdown() {
      const serverNowMs = Date.now() + serverClockOffsetMs
      const secondsLeft = Math.max(0, Math.ceil(examDeadlineAt! - serverNowMs / 1000))
      setExamSecondsLeft(secondsLeft)
      if (secondsLeft === 0 && stage === 'answering') void finalizeExamAtTimeout()
    }
    updateCountdown()
    const timer = window.setInterval(updateCountdown, 1000)
    return () => window.clearInterval(timer)
  }, [assessmentSessionId, examDeadlineAt, serverClockOffsetMs, source, stage])

  useEffect(() => {
    if (source !== 'lesson_practice' || !lessonDeadlineAt || !issuedQuestions || stage !== 'answering') return
    function updateCountdown() {
      const secondsLeft = Math.max(0, Math.ceil(lessonDeadlineAt! - (Date.now() + serverClockOffsetMs) / 1000))
      setLessonSecondsLeft(secondsLeft)
      if (secondsLeft === 0) void finalizeLessonAtTimeout()
    }
    updateCountdown()
    const timer = window.setInterval(updateCountdown, 1000)
    return () => window.clearInterval(timer)
  }, [lessonDeadlineAt, issuedQuestions, serverClockOffsetMs, source, stage])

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

  function formatSubmittedAnswer(question: Question, value: string): string {
    if (!value) return 'Chưa trả lời'
    if (question.type !== 'matching') return value
    const pairs = parseMatchingAnswer(value)
    return matchingLeftItems(question)
      .map((left) => `${left} → ${pairs[left] || '—'}`)
      .join('; ')
  }

  async function finalizeExamAtTimeout() {
    if (source !== 'classroom_exam' || !assessmentSessionId || examFinalizingRef.current) return
    examFinalizingRef.current = true
    setConfirmExamSubmit(false)
    setStage('submitting')
    setSaveStatus(null)
    try {
      const response = await fetch(`/api/student/assessment-sessions/${assessmentSessionId}/finalize`, { method: 'POST' })
      const data = await response.json().catch(() => ({}))
      if (response.status === 409) {
        examFinalizingRef.current = false
        setStage('answering')
        setSaveStatus('Hệ thống đang đồng bộ thời gian. Bài sẽ tự nộp ngay sau ít giây.')
        window.setTimeout(() => void finalizeExamAtTimeout(), 1200)
        return
      }
      if (!response.ok) throw new Error(data.error || 'Chưa thể kết thúc bài kiểm tra.')
      setStage('result-pending')
      await onAssessmentSubmitted?.()
    } catch (reason) {
      examFinalizingRef.current = false
      setSaveStatus(reason instanceof Error ? reason.message : 'Kết nối bị gián đoạn khi nộp bài.')
      setStage('answering')
    }
  }

  async function finalizeLessonAtTimeout() {
    if (source !== 'lesson_practice' || lessonFinalizingRef.current) return
    lessonFinalizingRef.current = true
    setStage('submitting')
    setSaveStatus(null)
    try {
      if (PREVIEW_MODE || viewerMode) {
        const result = gradeAssessment(localQuestions, answers)
        setServerResult(result)
        setSaveStatus(`Hết 15 phút. Kết quả ${result.score}/${result.total}; không lưu vào hồ sơ học sinh.`)
        setStage('summary')
        await onAssessmentSubmitted?.()
        return
      }
      if (!assessmentSessionId) throw new Error('Phiên làm bài chưa sẵn sàng.')
      const response = await fetch(`/api/student/assessment-sessions/${assessmentSessionId}/finalize`, { method: 'POST' })
      const data = await response.json().catch(() => ({}))
      if (response.status === 409) {
        lessonFinalizingRef.current = false
        setStage('answering')
        window.setTimeout(() => void finalizeLessonAtTimeout(), 1200)
        return
      }
      if (!response.ok || !data.result) throw new Error(data.error || 'Chưa thể tự nộp bài luyện tập.')
      setAnswers(data.answers ?? {})
      setServerResult(data.result)
      setSubmissionId(data.submissionId)
      setSaveStatus(`Hết 15 phút. Bài đã tự nộp và chấm ${data.result.score}/${data.result.total}.`)
      setStage('summary')
      await onAssessmentSubmitted?.()
    } catch (reason) {
      lessonFinalizingRef.current = false
      setSaveStatus(reason instanceof Error ? reason.message : 'Kết nối bị gián đoạn khi tự nộp bài. Hệ thống sẽ thử lại.')
      setStage('answering')
    }
  }

  async function submit() {
    if (stage === 'submitting') return
    setStage('submitting')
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
        setStage('summary')
        await onAssessmentSubmitted?.()
        return
      }
      if (user?.role !== 'student') {
        setSaveStatus(user ? 'Giáo viên và quản trị viên xem bài nhưng không lưu kết quả.' : 'Đăng nhập tài khoản học sinh để lưu kết quả.')
        setStage('answering')
        return
      }
      if (!assessmentSessionId) {
        setSaveStatus('Phiên làm bài chưa sẵn sàng. Hãy thử lại sau ít giây.')
        setStage('answering')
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
      if (res.status === 410 && source === 'classroom_exam') {
        examFinalizingRef.current = false
        await finalizeExamAtTimeout()
        return
      }
      if (res.status === 410 && source === 'lesson_practice') {
        await finalizeLessonAtTimeout()
        return
      }
      if (!res.ok) {
        setSaveStatus('Chưa lưu được kết quả. Bài làm của em vẫn được giữ nguyên để nộp lại.')
        setStage('answering')
        return
      }
      const data = await res.json()
      if (!data.result) {
        setSaveStatus(null)
        setStage('result-pending')
        await onAssessmentSubmitted?.()
        return
      }
      setServerResult(data.result)
      setSubmissionId(data.submissionId)
      if (data.autoSubmitted) setAnswers(data.answers ?? {})
      setSaveStatus(data.autoSubmitted
        ? `Hết 15 phút. Bài đã tự nộp và chấm ${data.result.score}/${data.result.total}.`
        : `Đã lưu kết quả ${data.result.score}/${data.result.total} do hệ thống chấm.`)
      setStage('summary')
      await onAssessmentSubmitted?.()
    } catch {
      setSaveStatus('Kết nối bị gián đoạn. Bài làm của em vẫn còn nguyên, hãy nộp lại.')
      setStage('answering')
    }
  }

  async function fetchRemediationExercises(topic: string, excludeIds: string[] = []) {
    setRemediationLoading(true)
    setRemediationError(null)
    try {
      if (PREVIEW_MODE || viewerMode) {
        const excluded = new Set(excludeIds)
        const available = localQuestions.filter((question) => !excluded.has(question.id))
        const matchingTopic = available.filter((question) => question.topic === topic)
        const selected = (matchingTopic.length > 0 ? matchingTopic : available).slice(0, 5)
        if (selected.length === 0) throw new Error('Chưa có câu hỏi phù hợp cho phần này.')
        setRemediationSessionId(null)
        setRemediationExercises(toPublicQuestions(selected).map(publicQuestionToUi))
        return
      }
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
      if (!res.ok) throw new Error('Chưa chuẩn bị được câu hỏi rèn luyện.')
      const data = await res.json()
      setRemediationSessionId(data.session.id)
      const exercises = (data.session.questions as PublicAssessmentQuestion[]).map(publicQuestionToUi)
      setRemediationExercises(exercises)
    } catch (error) {
      console.error('Failed to fetch remediation exercises:', error)
      setRemediationError(error instanceof Error ? error.message : 'Chưa chuẩn bị được câu hỏi rèn luyện.')
    } finally {
      setRemediationLoading(false)
    }
  }

  async function startRemediation(topic: string) {
    setStage('remediation')
    setRemediationTopic(topic)
    setRemediationAnswers({})
    setRemediationSubmitted(false)
    setRemediationCorrectIds(new Set())
    setRemediationAttempts(0)
    setRemediationSessionId(null)
    setRemediationExercises([])
    await fetchRemediationExercises(topic)
  }

  async function submitRemediation() {
    setRemediationSubmitted(true)
    const attempt = remediationAttempts + 1
    setRemediationAttempts(attempt)

    if (PREVIEW_MODE || viewerMode) {
      const exerciseIds = new Set(remediationExercises.map((question) => question.id))
      const result = gradeAssessment(
        localQuestions.filter((question) => exerciseIds.has(question.id)),
        remediationAnswers,
      )
      setRemediationCorrectIds(new Set(
        result.feedback.filter((item) => item.correct).map((item) => item.questionId),
      ))
      return
    }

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
    setRemediationLoading(false)
    setRemediationError(null)
    setStage('summary')
  }

  function setAnswer(id: string, value: string) {
    if (stage !== 'answering' || (source === 'lesson_practice' && lessonDeadlineAt !== null && Date.now() + serverClockOffsetMs >= lessonDeadlineAt * 1000)) return
    setAnswers((prev) => ({ ...prev, [id]: value }))
    setSaveStatus(null)
    setServerResult(null)
    setSubmissionId(null)
    setSelfAssessment('')
  }

  function setMatchingAnswer(questionId: string, left: string, right: string) {
    const current = parseMatchingAnswer(answers[questionId])
    setAnswer(questionId, JSON.stringify({ ...current, [left]: right }))
  }

  function startNewAttempt() {
    setAnswers({})
    setStage('answering')
    setSaveStatus(null)
    setServerResult(null)
    setAssessmentSessionId(null)
    setLessonDeadlineAt(null)
    setLessonSecondsLeft(null)
    lessonFinalizingRef.current = false
    draftRevisionRef.current = 0
    setDraftHydrated(false)
    setQuestionsLoading(true)
    setActiveQuestionIndex(0)
    setAttemptRevision((value) => value + 1)
  }

  async function updateSelfAssessment(value: string) {
    setSelfAssessment(value)
    if (PREVIEW_MODE || viewerMode || !submissionId) return
    try {
      const response = await fetch(`/api/student/submissions/${submissionId}/self-assessment`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selfAssessment: value }),
      })
      setSaveStatus(response.ok ? 'Đã lưu phần tự đánh giá.' : 'Chưa lưu được phần tự đánh giá.')
    } catch {
      setSaveStatus('Kết nối bị gián đoạn, chưa lưu được phần tự đánh giá.')
    }
  }

  // ── Remediation inline view ───────────────────────────────────────────────
  const practiceLearnerName = user?.role === 'student' ? learnerDisplayName(user.name) : null
  const scorePercent = serverResult && serverResult.total > 0
    ? Math.round((serverResult.score / serverResult.total) * 100)
    : 0
  const scoreTone = scorePercent === 100
    ? 'mastered'
    : scorePercent >= 80
      ? 'strong'
      : scorePercent >= 60
        ? 'steady'
        : 'focus'
  const isQuestionStage = stage === 'answering' || stage === 'submitted-answers' || stage === 'review'
  const isReadOnlyStage = stage === 'submitted-answers' || stage === 'review'
  const showAnswerFeedback = stage === 'review'
  const displayedQuestions = stage === 'answering'
    ? questions.map((question, index) => ({ question, index }))
    : activeQuestion
      ? [{ question: activeQuestion, index: activeQuestionIndex }]
      : []
  const isExam = source === 'classroom_exam'
  const isTimedLesson = source === 'lesson_practice'
  const examTimeIsLow = isExam && examSecondsLeft !== null && examSecondsLeft <= 300
  const lessonTimeIsLow = isTimedLesson && lessonSecondsLeft !== null && lessonSecondsLeft <= 300

  function goToQuestion(index: number) {
    setActiveQuestionIndex(index)
    requestAnimationFrame(() => {
      const root = scrollRootRef.current
      const question = document.getElementById(`practice-question-${index}`)
      if (!root || !question) return
      const offset = window.matchMedia('(max-width: 768px)').matches ? 180 : 16
      root.scrollTo({ top: root.scrollTop + question.getBoundingClientRect().top - root.getBoundingClientRect().top - offset, behavior: 'smooth' })
    })
  }

  if (stage === 'remediation') {
    const remediationUsesLocalGrading = PREVIEW_MODE || viewerMode
    const allCorrect = remediationSubmitted
      && remediationExercises.every((q) => remediationCorrectIds.has(q.id))

    // Only require answers for questions not yet locked as correct
    const allRemainingAnswered = remediationExercises
      .filter((q) => !(remediationSubmitted && remediationCorrectIds.has(q.id)))
      .every((q) => remediationAnswers[q.id]?.trim())

    return (
      <div ref={scrollRootRef} className="practice-root practice-remediation-stage h-full overflow-y-auto bg-slate-50 p-5 text-slate-800">
        <div ref={stagePanelRef} tabIndex={-1} className="mx-auto max-w-3xl outline-none">
          {/* Header */}
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-600">Rèn luyện</p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">
                {TOPIC_LABELS[remediationTopic as Topic] ?? remediationTopic ?? 'Phần kiến thức cần ôn'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {allCorrect
                  ? '🎉 Bạn đã trả lời đúng tất cả câu hỏi!'
                  : remediationAttempts > 0
                  ? `Em đã đúng ${remediationCorrectIds.size}/${remediationExercises.length} câu. Chọn lượt mới để luyện tiếp.`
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

          {remediationLoading && (
            <section className="practice-stage-loading" role="status" aria-live="polite">
              <span aria-hidden="true"><i /><i /><i /></span>
              <p>Đang chuẩn bị câu hỏi phù hợp</p>
              <h2>Hệ thống đang chọn bài theo phần em cần luyện.</h2>
            </section>
          )}

          {remediationError && !remediationLoading && (
            <section className="practice-stage-error" role="alert">
              <div><b>Chưa mở được phần rèn luyện.</b><p>{remediationError}</p></div>
              <button type="button" onClick={() => remediationTopic && void fetchRemediationExercises(remediationTopic)}>Thử lại</button>
            </section>
          )}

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
                      <QuestionAssetFigure assetSpec={question.assetSpec} />
                    </div>
                    {!isChoiceQuestion(question) && (
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 border border-slate-200">
                        {question.type === 'matching' ? 'Ghép cặp' : 'Điền ô'}
                      </span>
                    )}
                  </div>

                  {/* Choice */}
                  {isChoiceQuestion(question) && Array.isArray(question.options) && (
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {(question.options as string[]).map((option) => (
                        <label
                          key={option}
                          className={`rounded-xl border px-3 py-2 text-sm transition ${
                            wasSubmitted
                              ? currentAnswer === option
                                ? isLocked
                                  ? 'cursor-default border-emerald-50 bg-emerald-50 text-emerald-800'
                                  : 'cursor-default border-amber-300 bg-amber-50 text-amber-900'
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
                              !wasSubmitted &&
                              setRemediationAnswers((prev) => ({ ...prev, [question.id]: e.target.value }))
                            }
                            disabled={wasSubmitted}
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
                              disabled={wasSubmitted}
                              onChange={(event) => {
                                if (wasSubmitted) return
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
                      {wasSubmitted ? (
                        <div className={`rounded-xl border px-3 py-2 text-sm ${isLocked ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>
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
                      ✗ Chưa đúng. Xem lại gợi ý rồi luyện một lượt mới.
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
          {remediationExercises.length > 0 && <div className="practice-remediation-actions mt-4 flex gap-2">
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
                  disabled={remediationUsesLocalGrading
                    ? !allRemainingAnswered
                    : remediationSessionId
                      ? !allRemainingAnswered
                      : remediationAttempts === 0}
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
                  {remediationAttempts === 0 ? 'Chấm điểm' : remediationSessionId ? 'Chấm lượt mới' : 'Luyện lượt mới'}
                </button>
                {remediationAttempts === 0 && <button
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
                  className="rounded-xl border border-slate-300 bg-white px-4 py-3 font-medium text-slate-700 hover:bg-slate-50"
                >
                  Đổi câu hỏi khác
                </button>}
              </>
            )}
          </div>}
        </div>
      </div>
    )
  }

  // ── Main practice view ────────────────────────────────────────────────────
  return (
    <div ref={scrollRootRef} className={`practice-root practice-stage-${stage} ${isTimedLesson ? 'is-timed-lesson' : ''} h-full overflow-y-auto bg-slate-50 p-5 text-slate-800`}>
      <div ref={stagePanelRef} tabIndex={-1} className={`mx-auto max-w-3xl outline-none ${isTimedLesson && stage === 'answering' ? 'practice-answering-layout' : ''}`}>
        {stage === 'answering' && !isTimedLesson && <div className="practice-heading mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{isExam ? 'Bài kiểm tra trên lớp' : source === 'self_practice' ? `Tự luyện · ${questions.length} câu` : 'Luyện tập · 10 câu'}</p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">{isExam ? examTitle : shapeData?.nameVi ?? curriculumLesson?.title ?? shape}</h2>
            <p className="mt-1 text-sm text-slate-550">{isExam ? examInstructions || `${shapeData?.nameVi ?? curriculumLesson?.title ?? shape} · ${questions.length || 10} câu. Bài được tự động lưu và sẽ nộp khi hết giờ.` : source === 'self_practice' ? 'Không giới hạn thời gian. Bài đang làm được tự động lưu để em tiếp tục khi cần.' : 'Em có 15 phút. Hết giờ, bài tự nộp và chấm điểm theo các câu đã trả lời.'}</p>
          </div>
          {isExam ? <div className={`practice-exam-clock ${examTimeIsLow ? 'is-low' : ''}`} role="timer" aria-live={examTimeIsLow ? 'polite' : 'off'}><span>Thời gian còn lại</span><strong>{formatExamCountdown(examSecondsLeft)}</strong><small>Bài tự nộp khi về 00:00</small></div> : onClose && (
            <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100">
              Đóng
            </button>
          )}
        </div>}

        {stage === 'submitting' && (
          <section className="practice-submitting-screen" role="status" aria-live="polite">
            <div className="practice-submitting-mark" aria-hidden="true"><i /><i /><span>✓</span></div>
            <p>{isExam ? 'Đang nộp bài' : 'Đang chấm bài'}</p>
            <h2>{isExam ? 'Hệ thống đang khóa và lưu bài kiểm tra của em.' : `Hệ thống đang kiểm tra ${questions.length} câu trả lời của em.`}</h2>
            <span>Giữ nguyên màn hình trong giây lát.</span>
          </section>
        )}

        {stage === 'result-pending' && (
          <section className="practice-exam-pending" aria-labelledby="exam-pending-title">
            <div className="practice-exam-pending-mark" aria-hidden="true"><i /><span>✓</span></div>
            <p>Đã ghi nhận bài làm</p>
            <h2 id="exam-pending-title">Em đã nộp bài kiểm tra.</h2>
            <span>Giáo viên sẽ công bố điểm sau khi thời gian làm bài kết thúc.</span>
            <dl><div><dt>Bài kiểm tra</dt><dd>{examTitle ?? shapeData?.nameVi ?? curriculumLesson?.title ?? shape}</dd></div><div><dt>Trạng thái</dt><dd>Đã nộp · chờ công bố kết quả</dd></div></dl>
            <button type="button" onClick={onClose}>Về danh sách bài kiểm tra <span aria-hidden="true">→</span></button>
          </section>
        )}

        {stage === 'summary' && serverResult && (
          <section className={`practice-summary-screen is-${scoreTone}`} aria-labelledby="practice-summary-title">
            <header className="practice-summary-hero">
              <div>
                <span>Hoàn thành lượt luyện tập</span>
                <h2 id="practice-summary-title">{practiceLearnerName ? `Kết quả của ${practiceLearnerName}` : 'Kết quả của em'}</h2>
                <p>{practiceResultMessage(serverResult, practiceLearnerName)}</p>
              </div>
              <div className="practice-score-ring" aria-label={`${serverResult.score} trên ${serverResult.total} câu đúng`}>
                <svg viewBox="0 0 42 42" aria-hidden="true">
                  <circle cx="21" cy="21" r="16" pathLength="100" />
                  <circle cx="21" cy="21" r="16" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - scorePercent} />
                </svg>
                <div><strong>{serverResult.score}<small>/{serverResult.total}</small></strong><span>câu đúng</span></div>
              </div>
            </header>

            <div className="practice-summary-stats">
              <div><span>Đúng</span><strong>{serverResult.score}</strong><small>câu đã nắm được</small></div>
              <div><span>Cần xem lại</span><strong>{serverResult.total - serverResult.score}</strong><small>câu có lời giải</small></div>
              <div><span>Mức hoàn thành</span><strong>{scorePercent}%</strong><small>của lượt này</small></div>
            </div>

            {(serverResult.weakPracticeTopics?.length || serverResult.weakTopics.length > 0) ? (
              <div className="practice-weak-topics">
                <span>Phần nên xem lại</span>
                {Boolean(serverResult.weakTeacherCategories?.length) && <div>{serverResult.weakTeacherCategories?.map((category) => <b key={category}>Dạng: {TEACHER_CATEGORY_LABELS[category]}</b>)}</div>}
                {Boolean(serverResult.weakTeacherLevels?.length) && <div>{serverResult.weakTeacherLevels?.map((level) => <b key={level}>Loại: {level}</b>)}</div>}
                <div>{serverResult.weakPracticeTopics?.length
                  ? serverResult.weakPracticeTopics.map((topic) => <b key={topic}>{PRACTICE_TOPIC_LABELS[topic]}</b>)
                  : serverResult.weakTopics.map((topic) => <b key={topic}>{TOPIC_LABELS[topic] ?? topic}</b>)}</div>
              </div>
            ) : (
              <div className="practice-summary-mastered"><span aria-hidden="true">✓</span><p>Em đã nắm chắc các phần kiến thức trong lượt này.</p></div>
            )}

            <div className="practice-summary-actions">
              <button type="button" className="is-primary" onClick={() => { setActiveQuestionIndex(0); setStage('review') }}>
                <span><b>Xem đáp án và lời giải</b><small>Hiểu vì sao từng câu đúng hoặc sai</small></span><i aria-hidden="true">→</i>
              </button>
              <button type="button" className="is-secondary" onClick={() => { setActiveQuestionIndex(0); setStage('submitted-answers') }}>
                <span><b>Xem lại bài em đã nộp</b><small>Giữ nguyên các câu trả lời của em</small></span><i aria-hidden="true">↗</i>
              </button>
            </div>

            <section className="practice-self-assessment" aria-labelledby="self-assessment-title">
              <div><p id="self-assessment-title">{practiceLearnerName ? `${practiceLearnerName}, sau lượt này em thấy thế nào?` : 'Sau lượt này, em thấy thế nào?'}</p><span>Không tính vào điểm.</span></div>
              <div>
                {(SELF_ASSESSMENT.options as string[]).map((option) => (
                  <label key={option} className={selfAssessment === option ? 'is-selected' : ''}>
                    <input type="radio" name="post-result-self-assessment" value={option} checked={selfAssessment === option} onChange={(event) => void updateSelfAssessment(event.target.value)} />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </section>

            {serverResult.weakTopics.length > 0 && !viewerMode && (
              <RemediationPrompt weakTopics={serverResult.weakTopics} onStartRemediation={startRemediation} />
            )}

            {saveStatus && <p className="practice-save-status" role="status">{saveStatus}</p>}
            <footer className="practice-summary-footer">
              <button type="button" onClick={startNewAttempt}>Làm lượt mới</button>
              {onClose && <button type="button" className="is-continue" onClick={onClose}>{source === 'self_practice' ? 'Về trang luyện tập' : 'Tiếp tục bài học'} <span aria-hidden="true">→</span></button>}
            </footer>
          </section>
        )}

        {isQuestionStage && <>
          {stage === 'answering' && isTimedLesson && <aside className="practice-question-sidebar" aria-label="Thời gian và tiến độ làm bài">
            <div className={`practice-lesson-clock ${lessonTimeIsLow ? 'is-low' : ''}`} role="timer" aria-live={lessonTimeIsLow ? 'polite' : 'off'}>
              <span>Thời gian còn lại</span>
              <strong>{formatExamCountdown(lessonSecondsLeft)}</strong>
              <small>Tự nộp và chấm điểm khi hết giờ</small>
            </div>
            <nav aria-label="Chọn câu hỏi để làm">
              <div className="practice-question-sidebar-heading"><strong>Câu hỏi</strong><span>{questions.length - unansweredCount}/{questions.length} đã làm</span></div>
              <div className="practice-question-sidebar-map">
                {questions.map((question, index) => <button
                  key={question.id}
                  type="button"
                  className={`${isQuestionAnswered(question) ? 'is-answered' : 'is-unanswered'} ${index === activeQuestionIndex ? 'is-current' : ''}`}
                  aria-current={index === activeQuestionIndex ? 'step' : undefined}
                  aria-label={`Câu ${index + 1}, ${isQuestionAnswered(question) ? 'đã làm' : 'chưa làm'}`}
                  onClick={() => goToQuestion(index)}
                >{index + 1}</button>)}
              </div>
              <p><i /> Đã làm <i /> Chưa làm</p>
            </nav>
          </aside>}
          {isReadOnlyStage && (
            <header className="practice-stage-toolbar">
              <button type="button" onClick={() => setStage('summary')}>← Về tổng kết</button>
              <div><span>{stage === 'review' ? 'Đáp án và lời giải' : 'Bài em đã nộp'}</span><b>Câu {activeQuestionIndex + 1}/{questions.length}</b></div>
            </header>
          )}

          <div className="practice-mobile-progress" aria-live="polite">
            <div><span>Câu {Math.min(activeQuestionIndex + 1, questions.length || 1)} / {questions.length || 10}</span><b>{stage === 'review' ? 'Xem lời giải' : stage === 'submitted-answers' ? 'Bài đã nộp' : TOPIC_LABELS[activeQuestion?.topic ?? 'custom']}</b></div>
            <span><i style={{ width: `${questions.length > 0 ? ((activeQuestionIndex + 1) / questions.length) * 100 : 0}%` }} /></span>
          </div>

          <nav className={`practice-mobile-question-map ${isReadOnlyStage ? 'is-stage-map' : ''}`} aria-label={`Chuyển nhanh giữa ${questions.length} câu hỏi`}>
            {questions.map((question, index) => {
              const feedback = serverResult?.feedback.find((item) => item.questionId === question.id)
              const statusClass = stage === 'review' && feedback
                ? feedback.correct ? 'is-correct' : 'is-incorrect'
                : isQuestionAnswered(question) ? 'is-answered' : ''
              return (
                <button key={question.id} type="button" className={`${statusClass} ${index === activeQuestionIndex ? 'is-current' : ''}`} aria-current={index === activeQuestionIndex ? 'step' : undefined} aria-label={`Câu ${index + 1}${feedback && stage === 'review' ? feedback.correct ? ', đúng' : ', cần xem lại' : isQuestionAnswered(question) ? ', đã trả lời' : ', chưa trả lời'}`} onClick={() => goToQuestion(index)}>
                  {index + 1}
                </button>
              )
            })}
          </nav>

        <div className={`practice-question-list ${isReadOnlyStage ? 'is-focused' : ''}`} aria-busy={stage === 'answering' && questionsLoading}>
          {questionsLoading && questions.length === 0 && <PracticeQuestionSkeleton />}
          {!questionsLoading && questions.length === 0 && (
            <div className="practice-question-empty" role="status">
              <b>Chưa mở được bộ câu hỏi.</b>
              <p>Hãy đóng phần luyện tập rồi mở lại sau ít giây.</p>
            </div>
          )}
          {displayedQuestions.map(({ question, index }) => {
            const value = answers[question.id] ?? ''
            const serverFeedback = serverResult?.feedback.find((item) => item.questionId === question.id)
            const result = serverFeedback
            const expectedAnswer = serverFeedback?.expectedAnswer
            return (
              <article id={`practice-question-${index}`} key={question.id} className={`practice-question-card rounded-2xl border border-slate-200 bg-white p-4 ${index === activeQuestionIndex ? 'is-current' : ''} ${isReadOnlyStage ? 'is-readonly' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <MathPrompt index={index + 1} text={question.prompt} className="font-medium leading-relaxed" />
                    <QuestionAssetFigure assetSpec={question.assetSpec} />
                  </div>
                  {!isChoiceQuestion(question) && (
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
                            disabled={isReadOnlyStage}
                            onChange={(event) => !isReadOnlyStage && setMatchingAnswer(question.id, left, event.target.value)}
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
                ) : isChoiceQuestion(question) && question.options ? (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {(question.options as string[]).map((option) => (
                      <label key={option} className={`practice-choice-option rounded-xl border px-3 py-2 text-sm transition ${value === option ? 'is-selected' : ''} ${isReadOnlyStage ? 'is-readonly' : ''} ${showAnswerFeedback && result && value === option ? result.correct ? 'is-correct' : 'is-incorrect' : ''} ${showAnswerFeedback && !result?.correct && expectedAnswer === option ? 'is-expected' : ''}`}>
                        <input type="radio" name={question.id} value={option} checked={value === option} disabled={isReadOnlyStage} onChange={(event) => setAnswer(question.id, event.target.value)} className="mr-2 accent-indigo-500" />
                        <MathSpan text={option} />
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="mt-3">
                    {isReadOnlyStage ? (
                      <div className="practice-readonly-answer"><span>Em đã trả lời</span><MathSpan text={value || 'Chưa trả lời'} /></div>
                    ) : (
                      <MathInput value={value} onChange={(latex) => setAnswer(question.id, latex)} placeholder="Nhập công thức toán học…" showPreview={true} compact={true} />
                    )}
                  </div>
                )}

                {showAnswerFeedback && result && (
                  <div className={`practice-feedback mt-3 rounded-xl px-3 py-2 text-sm ${result.correct ? 'is-correct' : 'is-incorrect'}`}>
                    <header><span aria-hidden="true">{result.correct ? '✓' : '↗'}</span><b>{result.correct ? 'Em đã trả lời đúng.' : 'Câu này cần xem lại.'}</b></header>
                    <dl>
                      <div><dt>Em đã trả lời</dt><dd><MathSpan text={formatSubmittedAnswer(question, value)} /></dd></div>
                      {expectedAnswer && <div><dt>Đáp án đúng</dt><dd><MathSpan text={expectedAnswer} /></dd></div>}
                    </dl>
                    {!result.correct && serverFeedback?.feedbackMessage && <p className="practice-feedback-diagnostic">{serverFeedback.feedbackMessage}</p>}
                    <p>{serverFeedback?.explanation || question.hint}</p>
                  </div>
                )}
                {stage === 'submitted-answers' && <div className="practice-submitted-note"><span aria-hidden="true">◇</span><p>Câu trả lời đã được khóa sau khi nộp bài.</p></div>}
              </article>
            )
          })}
        </div>

        {stage === 'answering' && <>
          <div className="practice-desktop-actions mt-4 flex gap-2">
            <button type="button" disabled={questions.length === 0 || (source === 'self_practice' && !allAnswered) || questionsLoading} onClick={() => isExam ? setConfirmExamSubmit(true) : void submit()} className="flex-1 rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400">Nộp bài{isExam && unansweredCount > 0 ? ` · còn ${unansweredCount} câu trống` : ''}</button>
          </div>
          {saveStatus && (!isTimedLesson || saveStatus !== 'Chế độ công khai: kết quả không được lưu.') && <p className="practice-save-status" role="status">{saveStatus}</p>}
        </>}

        {isReadOnlyStage && (
          <div className="practice-stage-actions">
            <button type="button" className="is-secondary" disabled={activeQuestionIndex === 0} onClick={() => setActiveQuestionIndex((index) => Math.max(0, index - 1))}>Câu trước</button>
            <button type="button" onClick={() => {
              if (activeQuestionIndex < questions.length - 1) setActiveQuestionIndex((index) => index + 1)
              else if (stage === 'submitted-answers') { setActiveQuestionIndex(0); setStage('review') }
              else setStage('summary')
            }}>{activeQuestionIndex < questions.length - 1 ? 'Câu tiếp theo' : stage === 'submitted-answers' ? 'Xem lời giải' : 'Về tổng kết'} <span aria-hidden="true">→</span></button>
          </div>
        )}

        <div className="practice-mobile-actionbar">
          <button type="button" className="is-secondary" disabled={activeQuestionIndex === 0} onClick={() => setActiveQuestionIndex((index) => Math.max(0, index - 1))}>Câu trước</button>
          {stage === 'answering' ? (
            <button type="button" disabled={(source === 'self_practice' && !activeQuestionAnswered) || questionsLoading} onClick={() => {
              if (activeQuestionIndex < questions.length - 1) { setActiveQuestionIndex((index) => index + 1); return }
              if (source === 'self_practice' && !allAnswered) {
                const firstMissingIndex = questions.findIndex((question) => !isQuestionAnswered(question))
                if (firstMissingIndex >= 0) setActiveQuestionIndex(firstMissingIndex)
                return
              }
              if (isExam) setConfirmExamSubmit(true)
              else void submit()
            }}>
              {activeQuestionIndex < questions.length - 1 ? 'Câu tiếp theo' : source === 'self_practice' && unansweredCount > 0 ? `Còn ${unansweredCount} câu` : 'Nộp bài'} <span aria-hidden="true">→</span>
            </button>
          ) : (
            <button type="button" onClick={() => {
              if (activeQuestionIndex < questions.length - 1) setActiveQuestionIndex((index) => index + 1)
              else if (stage === 'submitted-answers') { setActiveQuestionIndex(0); setStage('review') }
              else setStage('summary')
            }}>{activeQuestionIndex < questions.length - 1 ? 'Câu tiếp theo' : stage === 'submitted-answers' ? 'Xem lời giải' : 'Về tổng kết'} <span aria-hidden="true">→</span></button>
          )}
        </div>
          </>}
      </div>
      {confirmExamSubmit && <div className="practice-exam-confirm" role="dialog" aria-modal="true" aria-labelledby="confirm-exam-title"><div><span>Xác nhận nộp bài</span><h2 id="confirm-exam-title">Em muốn kết thúc bài kiểm tra?</h2><p>{unansweredCount > 0 ? `Em còn ${unansweredCount} câu chưa trả lời. Sau khi nộp, em không thể quay lại sửa bài.` : 'Sau khi nộp, em không thể quay lại sửa bài. Kết quả sẽ hiển thị khi giáo viên công bố.'}</p><footer><button type="button" onClick={() => setConfirmExamSubmit(false)}>Tiếp tục làm bài</button><button type="button" className="is-confirm" onClick={() => { setConfirmExamSubmit(false); void submit() }}>Nộp bài ngay</button></footer></div></div>}
    </div>
  )
}
