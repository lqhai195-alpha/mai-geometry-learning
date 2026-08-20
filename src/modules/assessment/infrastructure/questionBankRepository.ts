import { and, eq, inArray } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { exerciseBank } from '@/db/schema'
import type { ClassroomExamDifficulty } from '../domain/exam'
import {
  CANONICAL_QUESTION_BANKS,
  type CanonicalQuestion,
} from '../domain/canonicalQuestionBank'
import type { AssessmentQuestion, GradedTopic, QuestionDifficulty } from '../domain/question'
import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'

const DIFFICULTIES: QuestionDifficulty[] = ['easy', 'medium', 'hard']
const EXAM_WEIGHTS: Record<ClassroomExamDifficulty, Record<QuestionDifficulty, number>> = {
  easy: { easy: 0.6, medium: 0.3, hard: 0.1 },
  medium: { easy: 0.3, medium: 0.5, hard: 0.2 },
  hard: { easy: 0.2, medium: 0.4, hard: 0.4 },
}

function parseJson<T>(value: string | null): T | undefined {
  if (!value) return undefined
  try {
    return JSON.parse(value) as T
  } catch {
    return undefined
  }
}

function rowToQuestion(row: typeof exerciseBank.$inferSelect): AssessmentQuestion {
  const options = parseJson<AssessmentQuestion['options']>(row.options)
  const normalizedType = row.questionType === 'blank' && Array.isArray(options) && options.length === 4
    ? 'choice_blank'
    : row.questionType as AssessmentQuestion['type']
  return {
    id: row.id,
    type: normalizedType,
    topic: row.topic as GradedTopic,
    prompt: row.prompt,
    options,
    answer: row.answer,
    explanation: row.explanation,
    hint: row.hint,
    difficulty: row.difficulty as QuestionDifficulty,
    skill: row.skillCode as AssessmentQuestion['skill'],
    shapeKey: row.shapeKey,
    canonicalKey: row.canonicalKey ?? undefined,
    variantFamilyId: row.variantFamilyId ?? undefined,
    skillCode: row.skillCode ?? undefined,
    subtopicCode: row.subtopicCode ?? undefined,
    gradeLevel: row.gradeLevel as 7 | 8 | 9 | undefined,
    correctOptionId: row.correctOptionId ?? undefined,
    answerSpec: parseJson<Record<string, unknown>>(row.answerSpec),
    assetSpec: parseJson<Record<string, unknown>>(row.assetSpec),
    sourceKind: row.sourceKind ?? undefined,
    sourceFile: row.sourceFile,
    sourcePage: row.sourcePage,
    sourceItemNo: row.sourceItemNo,
    status: row.status as AssessmentQuestion['status'],
    isAiGenerated: row.isAiGenerated === 1,
  }
}

function shuffled<T>(values: readonly T[], random: () => number): T[] {
  const next = [...values]
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1))
    ;[next[index], next[swapIndex]] = [next[swapIndex]!, next[index]!]
  }
  return next
}

function catalogQuestions(shapeKeys: string[]): CanonicalQuestion[] {
  return [...new Set(shapeKeys)].flatMap((shapeKey) => [
    ...(CANONICAL_QUESTION_BANKS[shapeKey as CoreLessonKey] ?? []),
  ])
}

async function publishedQuestions(shapeKeys: string[]): Promise<AssessmentQuestion[]> {
  const uniqueShapeKeys = [...new Set(shapeKeys)]
  if (uniqueShapeKeys.length === 0) return []
  if (!isDbConfigured()) return catalogQuestions(uniqueShapeKeys)
  const rows = await db.select().from(exerciseBank).where(and(
    inArray(exerciseBank.shapeKey, uniqueShapeKeys),
    eq(exerciseBank.status, 'published'),
  ))
  // Keep the app usable during migrations and isolated tests; published DB rows
  // remain the source of truth whenever they exist.
  return rows.length > 0 ? rows.map(rowToQuestion) : catalogQuestions(uniqueShapeKeys)
}

function targetCounts(total: number, weights: Record<QuestionDifficulty, number>) {
  const entries = DIFFICULTIES.map((difficulty) => {
    const exact = total * weights[difficulty]
    return { difficulty, count: Math.floor(exact), remainder: exact - Math.floor(exact) }
  })
  let remaining = total - entries.reduce((sum, entry) => sum + entry.count, 0)
  for (const entry of [...entries].sort((left, right) => right.remainder - left.remainder)) {
    if (remaining <= 0) break
    entry.count += 1
    remaining -= 1
  }
  return Object.fromEntries(entries.map((entry) => [entry.difficulty, entry.count])) as Record<QuestionDifficulty, number>
}

function selectByTargets(input: {
  questions: AssessmentQuestion[]
  count: number
  targets: Record<QuestionDifficulty, number>
  random: () => number
  requireVisual?: boolean
}) {
  const selected: AssessmentQuestion[] = []
  const selectedIds = new Set<string>()
  const selectedFamilies = new Set<string>()
  const remainingTargets = { ...input.targets }
  function add(question: AssessmentQuestion) {
    selectedIds.add(question.id)
    if (question.variantFamilyId) selectedFamilies.add(question.variantFamilyId)
    selected.push(question)
  }
  function take(candidates: AssessmentQuestion[], count: number) {
    for (const question of shuffled(candidates, input.random)) {
      if (selected.length >= input.count || count <= 0) break
      if (selectedIds.has(question.id)) continue
      if (question.variantFamilyId && selectedFamilies.has(question.variantFamilyId)) continue
      add(question)
      count -= 1
    }
  }

  if (input.requireVisual) {
    const visualCandidates = shuffled(input.questions.filter((question) => (
      question.assetSpec?.kind === 'question-image'
      && question.difficulty
      && remainingTargets[question.difficulty] > 0
    )), input.random)
    const visual = visualCandidates[0]
    if (visual?.difficulty) {
      add(visual)
      remainingTargets[visual.difficulty] -= 1
    }
  }

  for (const difficulty of DIFFICULTIES) {
    take(input.questions.filter((question) => question.difficulty === difficulty), remainingTargets[difficulty])
  }
  if (selected.length < input.count) take(input.questions, input.count - selected.length)
  if (selected.length !== input.count) return null
  return shuffled(selected, input.random).map((question) => ({
    ...question,
    options: Array.isArray(question.options) && question.options.every((item) => typeof item === 'string')
      ? shuffled(question.options as string[], input.random)
      : question.options,
  }))
}

export async function publishedQuestionCapacity(shapeKeys: string[]) {
  const questions = await publishedQuestions(shapeKeys)
  return {
    total: questions.length,
    byDifficulty: Object.fromEntries(DIFFICULTIES.map((difficulty) => [
      difficulty,
      questions.filter((question) => question.difficulty === difficulty).length,
    ])) as Record<QuestionDifficulty, number>,
  }
}

export async function selectPublishedStandardAssessment(input: {
  shapeKey: string
  topic?: GradedTopic
  random?: () => number
}) {
  const random = input.random ?? Math.random
  const questions = (await publishedQuestions([input.shapeKey]))
    .filter((question) => !input.topic || question.topic === input.topic)
  return selectByTargets({
    questions,
    count: 10,
    targets: { easy: 4, medium: 4, hard: 2 },
    random,
    requireVisual: true,
  })
}

export async function selectPublishedClassroomAssessment(input: {
  shapeKeys: string[]
  questionCount: number
  difficulty: ClassroomExamDifficulty
  random?: () => number
}) {
  const random = input.random ?? Math.random
  const questions = await publishedQuestions(input.shapeKeys)
  return selectByTargets({
    questions,
    count: input.questionCount,
    targets: targetCounts(input.questionCount, EXAM_WEIGHTS[input.difficulty]),
    random,
    requireVisual: input.questionCount >= 5,
  })
}

export async function selectPublishedRemediation(input: {
  shapeKey: string
  topic: GradedTopic
  excludeQuestionIds?: string[]
  count?: number
  random?: () => number
}) {
  const excluded = new Set((input.excludeQuestionIds ?? []).map((id) => id.replace(/^remediation-/, '')))
  const questions = (await publishedQuestions([input.shapeKey])).filter((question) => (
    question.topic === input.topic && !excluded.has(question.id)
  ))
  return shuffled(questions, input.random ?? Math.random).slice(0, input.count ?? 5).map((question) => ({
    ...question,
    id: `remediation-${question.id}`,
  }))
}
