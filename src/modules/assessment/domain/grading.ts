import { isEquivalentMathAnswer } from '@/lib/geo-ai/practice/mathAnswer'
import { isMatchingCorrect, parseMatchingAnswer, type MatchingPair } from '@/lib/geo-ai/practice/matching'
import type { AnswerValue, AssessmentQuestion, AssessmentResult } from './question'

function answerAsString(answer: AnswerValue | undefined): string {
  return typeof answer === 'string' ? answer : JSON.stringify(answer ?? {})
}

function normalizeChoice(value: string): string {
  return value.trim().normalize('NFC').replace(/\s+/g, ' ')
}

function answerSpecValue(question: AssessmentQuestion, key: string): unknown {
  return question.answerSpec && typeof question.answerSpec === 'object'
    ? question.answerSpec[key]
    : undefined
}

function isCorrect(question: AssessmentQuestion, answer: AnswerValue | undefined): boolean {
  if (question.type === 'matching') {
    const pairs = Array.isArray(question.options) ? question.options as MatchingPair[] : []
    return isMatchingCorrect(pairs, parseMatchingAnswer(answerAsString(answer)))
  }

  const selectedAnswer = answerAsString(answer)
  if (!selectedAnswer.trim()) return false

  // Choice responses must match the selected option. Applying algebraic or
  // punctuation normalization here can turn distinct distractors into the
  // same value (for example `314` and `3.14`).
  if ((question.type === 'choice' || question.type === 'choice_blank')
    && Array.isArray(question.options)
    && question.options.every((option) => typeof option === 'string')) {
    return normalizeChoice(selectedAnswer) === normalizeChoice(question.answer)
  }

  const acceptedAnswers = answerSpecValue(question, 'acceptedAnswers')
  const expectedAnswers = [
    question.answer,
    ...(Array.isArray(acceptedAnswers)
      ? acceptedAnswers.filter((value): value is string => typeof value === 'string')
      : []),
  ]
  const toleranceValue = answerSpecValue(question, 'tolerance')
  const unitValue = answerSpecValue(question, 'unit')
  const tolerance = typeof toleranceValue === 'number' && Number.isFinite(toleranceValue)
    ? Math.max(0, toleranceValue)
    : undefined
  const expectedUnit = typeof unitValue === 'string' ? unitValue : undefined

  return expectedAnswers.some((expectedAnswer) => isEquivalentMathAnswer(selectedAnswer, expectedAnswer, {
    tolerance,
    expectedUnit,
    requireUnit: Boolean(expectedUnit),
  }))
}

export function gradeAssessment(
  questions: AssessmentQuestion[],
  answers: Record<string, AnswerValue>,
): AssessmentResult {
  const feedback = questions.map((question) => {
    const correct = isCorrect(question, answers[question.id])
    const selectedAnswer = answerAsString(answers[question.id])
    const optionIndex = Array.isArray(question.options) && question.options.every((option) => typeof option === 'string')
      ? (question.options as string[]).indexOf(selectedAnswer)
      : -1
    const diagnostics = question.answerSpec?.optionDiagnostics && typeof question.answerSpec.optionDiagnostics === 'object'
      ? question.answerSpec.optionDiagnostics as Record<string, { misconceptionCode?: string; feedback?: string }>
      : null
    const selectedDiagnostic = optionIndex >= 0 ? diagnostics?.[`option-${optionIndex + 1}`] : null
    return {
      questionId: question.id,
      correct,
      selectedAnswer,
      expectedAnswer: question.answer,
      explanation: question.explanation,
      misconceptionCode: correct ? null : selectedDiagnostic?.misconceptionCode ?? null,
      feedbackMessage: correct ? null : selectedDiagnostic?.feedback ?? null,
    }
  })

  return {
    score: feedback.filter((item) => item.correct).length,
    total: questions.length,
    weakTopics: Array.from(new Set(
      questions
        .filter((question, index) => !feedback[index]?.correct)
        .map((question) => question.topic),
    )),
    weakPracticeTopics: Array.from(new Set(
      questions
        .filter((question, index) => !feedback[index]?.correct && question.practiceTopicCode)
        .map((question) => question.practiceTopicCode!),
    )),
    weakTeacherCategories: Array.from(new Set(
      questions
        .filter((question, index) => !feedback[index]?.correct && question.sourceKind === 'teacher_docx')
        .map((question) => question.answerSpec?.teacherCategory)
        .filter((category): category is 'elements' | 'surface_area' | 'volume' =>
          category === 'elements' || category === 'surface_area' || category === 'volume'),
    )),
    weakTeacherLevels: Array.from(new Set(
      questions
        .filter((question, index) => !feedback[index]?.correct && question.sourceKind === 'teacher_docx')
        .map((question) => question.answerSpec?.teacherLevel)
        .filter((level): level is 'nhận biết' | 'thông hiểu' | 'vận dụng' =>
          level === 'nhận biết' || level === 'thông hiểu' || level === 'vận dụng'),
    )),
    feedback,
  }
}
