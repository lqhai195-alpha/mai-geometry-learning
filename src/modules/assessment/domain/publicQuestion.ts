import type { MatchingPair } from '@/lib/geo-ai/practice/matching'
import type { AssessmentQuestion, PublicAssessmentQuestion } from './question'

function deterministicSort(values: string[], seed: string) {
  return [...values].sort((left, right) => {
    const leftWeight = Array.from(`${seed}:${left}`).reduce((sum, char) => sum + char.charCodeAt(0), 0)
    const rightWeight = Array.from(`${seed}:${right}`).reduce((sum, char) => sum + char.charCodeAt(0), 0)
    return leftWeight - rightWeight || left.localeCompare(right, 'vi')
  })
}

export function toPublicQuestion(question: AssessmentQuestion): PublicAssessmentQuestion {
  const base = {
    id: question.id,
    type: question.type,
    topic: question.topic,
    prompt: question.prompt,
    hint: question.hint,
    assetSpec: question.assetSpec,
  }

  if (question.type !== 'matching') {
    return {
      ...base,
      options: Array.isArray(question.options) && question.options.every((item) => typeof item === 'string')
        ? question.options
        : undefined,
    }
  }

  const pairs = Array.isArray(question.options) ? question.options as MatchingPair[] : []
  return {
    ...base,
    matching: {
      left: pairs.map((pair) => pair.left),
      choices: deterministicSort(pairs.map((pair) => pair.right), question.id),
    },
  }
}

export function toPublicQuestions(questions: AssessmentQuestion[]) {
  return questions.map(toPublicQuestion)
}
