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
    return {
      questionId: question.id,
      correct,
      expectedAnswer: correct ? undefined : question.answer,
      explanation: correct ? undefined : question.explanation,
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
    feedback,
  }
}
