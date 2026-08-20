import { isEquivalentMathAnswer } from '@/lib/geo-ai/practice/mathAnswer'
import { isMatchingCorrect, parseMatchingAnswer, type MatchingPair } from '@/lib/geo-ai/practice/matching'
import type { AnswerValue, AssessmentQuestion, AssessmentResult } from './question'

function answerAsString(answer: AnswerValue | undefined): string {
  return typeof answer === 'string' ? answer : JSON.stringify(answer ?? {})
}

function isCorrect(question: AssessmentQuestion, answer: AnswerValue | undefined): boolean {
  if (question.type === 'matching') {
    const pairs = Array.isArray(question.options) ? question.options as MatchingPair[] : []
    return isMatchingCorrect(pairs, parseMatchingAnswer(answerAsString(answer)))
  }
  return isEquivalentMathAnswer(answerAsString(answer), question.answer)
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
    feedback,
  }
}
