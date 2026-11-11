import { and, eq, inArray } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { exerciseBank } from '@/db/schema'
import {
  CANONICAL_QUESTION_BANKS,
  type CanonicalQuestion,
} from '../domain/canonicalQuestionBank'
import { TEACHER_DOCX_APPROVED_QUESTIONS } from '../domain/teacherDocxApprovedBank'
import type { AssessmentQuestion, GradedTopic, PracticeTopicCode, QuestionDifficulty, QuestionVisualType, TeacherQuestionCategory, TeacherQuestionLevel } from '../domain/question'
import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'

const DIFFICULTIES: QuestionDifficulty[] = ['easy', 'medium', 'hard']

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
  const answerSpec = parseJson<Record<string, unknown>>(row.answerSpec)
  const assetSpec = parseJson<Record<string, unknown>>(row.assetSpec)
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
    answerSpec,
    assetSpec,
    practiceTopicCode: typeof answerSpec?.practiceTopicCode === 'string' ? answerSpec.practiceTopicCode as PracticeTopicCode : undefined,
    cognitiveLevel: typeof answerSpec?.cognitiveLevel === 'string' ? answerSpec.cognitiveLevel as AssessmentQuestion['cognitiveLevel'] : undefined,
    visualType: typeof assetSpec?.visualType === 'string' ? assetSpec.visualType as QuestionVisualType : assetSpec ? 'photo' : 'text',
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
    ...TEACHER_DOCX_APPROVED_QUESTIONS.filter((question) => question.shapeKey === shapeKey),
  ]).filter((question) => !question.isAiGenerated)
}

async function publishedQuestions(shapeKeys: string[]): Promise<AssessmentQuestion[]> {
  const uniqueShapeKeys = [...new Set(shapeKeys)]
  if (uniqueShapeKeys.length === 0) return []
  if (!isDbConfigured()) return catalogQuestions(uniqueShapeKeys)
  const allRows = await db.select().from(exerciseBank).where(inArray(exerciseBank.shapeKey, uniqueShapeKeys))
  if (allRows.length === 0) return catalogQuestions(uniqueShapeKeys)
  // Once a shape has database-managed questions, publication state is
  // authoritative: falling back to the catalog could reissue an archived row.
  return allRows
    .filter((row) => row.status === 'published' && row.isAiGenerated === 0)
    .map(rowToQuestion)
}

function selectByTargets(input: {
  questions: AssessmentQuestion[]
  count: number
  targets: Record<QuestionDifficulty, number>
  random: () => number
  requireVisual?: boolean
  excludeQuestionIds?: string[]
  allowPartial?: boolean
}) {
  const selected: AssessmentQuestion[] = []
  const selectedIds = new Set<string>()
  const selectedFamilies = new Set<string>()
  const remainingTargets = { ...input.targets }
  const excludedIds = new Set(input.excludeQuestionIds ?? [])
  function add(question: AssessmentQuestion) {
    selectedIds.add(question.id)
    if (question.variantFamilyId) selectedFamilies.add(question.variantFamilyId)
    selected.push(question)
  }
  function take(candidates: AssessmentQuestion[], count: number, allowExcluded = false) {
    for (const question of shuffled(candidates, input.random)) {
      if (selected.length >= input.count || count <= 0) break
      if (selectedIds.has(question.id)) continue
      if (!allowExcluded && excludedIds.has(question.id)) continue
      if (question.variantFamilyId && selectedFamilies.has(question.variantFamilyId)) continue
      add(question)
      count -= 1
    }
    return count
  }

  if (input.requireVisual) {
    const visualCandidates = shuffled(input.questions.filter((question) => (
      Boolean(question.assetSpec)
      && (Object.values(input.targets).every((count) => count === 0)
        || (question.difficulty && remainingTargets[question.difficulty] > 0))
    )), input.random)
    const visual = visualCandidates.find((question) => !excludedIds.has(question.id)) ?? visualCandidates[0]
    if (visual?.difficulty) {
      add(visual)
      if (remainingTargets[visual.difficulty] > 0) remainingTargets[visual.difficulty] -= 1
    }
  }

  for (const difficulty of DIFFICULTIES) {
    remainingTargets[difficulty] = take(
      input.questions.filter((question) => question.difficulty === difficulty),
      remainingTargets[difficulty],
    )
  }
  if (selected.length < input.count) take(input.questions, input.count - selected.length)
  // Recent-question avoidance is best effort. Prefer every unseen question
  // before reusing an older one, even when that slightly relaxes the target mix.
  for (const difficulty of DIFFICULTIES) {
    if (selected.length >= input.count) break
    if (remainingTargets[difficulty] <= 0) continue
    remainingTargets[difficulty] = take(
      input.questions.filter((question) => question.difficulty === difficulty),
      remainingTargets[difficulty],
      true,
    )
  }
  if (selected.length < input.count) take(input.questions, input.count - selected.length, true)
  if (input.allowPartial && selected.length < input.count) {
    // A small focused pool should expose every approved question, even when
    // several belong to the same variant family.
    for (const question of shuffled(input.questions, input.random)) {
      if (selected.length >= input.count) break
      if (!selectedIds.has(question.id)) add(question)
    }
  }
  if (selected.length === 0 || (!input.allowPartial && selected.length !== input.count)) return null
  return shuffled(selected, input.random).map((question) => {
    if (!Array.isArray(question.options) || !question.options.every((item) => typeof item === 'string')) return question
    const originalOptions = question.options as string[]
    const diagnostics = question.answerSpec?.optionDiagnostics && typeof question.answerSpec.optionDiagnostics === 'object'
      ? question.answerSpec.optionDiagnostics as Record<string, unknown>
      : {}
    const diagnosticsByValue = new Map(originalOptions.map((option, index) => [option, diagnostics[`option-${index + 1}`]]))
    const options = shuffled(originalOptions, input.random)
    const answerIndex = options.indexOf(question.answer)
    return {
      ...question,
      options,
      correctOptionId: answerIndex >= 0 ? `option-${answerIndex + 1}` : question.correctOptionId,
      answerSpec: {
        ...(question.answerSpec ?? {}),
        optionDiagnostics: Object.fromEntries(options.map((option, index) => [`option-${index + 1}`, diagnosticsByValue.get(option)])),
      },
    }
  })
}

function matchesTeacherTaxonomy(question: AssessmentQuestion, teacherLevel?: TeacherQuestionLevel, teacherCategory?: TeacherQuestionCategory) {
  return (!teacherLevel || question.answerSpec?.teacherLevel === teacherLevel)
    && (!teacherCategory || question.answerSpec?.teacherCategory === teacherCategory)
}

export async function publishedQuestionCapacity(shapeKeys: string[], filters: { teacherLevel?: TeacherQuestionLevel; teacherCategory?: TeacherQuestionCategory } = {}) {
  const questions = (await publishedQuestions(shapeKeys)).filter((question) => matchesTeacherTaxonomy(question, filters.teacherLevel, filters.teacherCategory))
  const byTaxonomy: Record<string, number> = {}
  for (const question of questions) {
    const key = `${String(question.answerSpec?.teacherLevel ?? '')}:${String(question.answerSpec?.teacherCategory ?? '')}`
    byTaxonomy[key] = (byTaxonomy[key] ?? 0) + 1
  }
  return {
    total: questions.length,
    byDifficulty: Object.fromEntries(DIFFICULTIES.map((difficulty) => [
      difficulty,
      questions.filter((question) => question.difficulty === difficulty).length,
    ])) as Record<QuestionDifficulty, number>,
    byTaxonomy,
  }
}

export async function selectPublishedStandardAssessment(input: {
  shapeKey: string
  topic?: GradedTopic
  practiceTopicCode?: PracticeTopicCode
  teacherLevel?: TeacherQuestionLevel
  teacherCategory?: TeacherQuestionCategory
  difficulty?: QuestionDifficulty
  excludeQuestionIds?: string[]
  random?: () => number
  allowPartial?: boolean
}) {
  const random = input.random ?? Math.random
  const questions = (await publishedQuestions([input.shapeKey]))
    .filter((question) => (
      (!input.topic || question.topic === input.topic)
      && (!input.practiceTopicCode || question.practiceTopicCode === input.practiceTopicCode)
      && (!input.teacherLevel || question.answerSpec?.teacherLevel === input.teacherLevel)
      && (!input.teacherCategory || question.answerSpec?.teacherCategory === input.teacherCategory)
    ))
  const targets: Record<QuestionDifficulty, number> = { easy: 4, medium: 4, hard: 2 }
  if (input.difficulty) {
    const available = Object.fromEntries(DIFFICULTIES.map((difficulty) => [
      difficulty,
      questions.filter((question) => question.difficulty === difficulty).length,
    ])) as Record<QuestionDifficulty, number>
    for (const difficulty of DIFFICULTIES) targets[difficulty] = 0
    targets[input.difficulty] = Math.min(10, available[input.difficulty])
    let remaining = 10 - targets[input.difficulty]
    const fallbackOrder = input.difficulty === 'easy'
      ? ['medium', 'hard'] as const
      : input.difficulty === 'medium'
        ? ['easy', 'hard'] as const
        : ['medium', 'easy'] as const
    for (const difficulty of fallbackOrder) {
      const count = Math.min(remaining, available[difficulty])
      targets[difficulty] = count
      remaining -= count
    }
  }
  return selectByTargets({
    questions,
    count: 10,
    targets,
    random,
    requireVisual: true,
    excludeQuestionIds: input.excludeQuestionIds,
    allowPartial: input.allowPartial,
  })
}

export async function selectPublishedClassroomAssessment(input: {
  shapeKeys: string[]
  questionCount: number
  teacherLevel?: TeacherQuestionLevel
  teacherCategory?: TeacherQuestionCategory
  random?: () => number
}) {
  const random = input.random ?? Math.random
  const questions = (await publishedQuestions(input.shapeKeys)).filter((question) => matchesTeacherTaxonomy(question, input.teacherLevel, input.teacherCategory))
  return selectByTargets({
    questions,
    count: input.questionCount,
    targets: { easy: 0, medium: 0, hard: 0 },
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
