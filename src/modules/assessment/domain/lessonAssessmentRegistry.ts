import type { ClassroomExamDifficulty } from './exam'
import type { AssessmentQuestion, QuestionDifficulty } from './question'
import type { MatchingPair } from '@/lib/geo-ai/practice/matching'
import { CUBE_QUESTION_BANK, selectCubeAssessment } from './cubeQuestionBank'
import { QUADRILATERAL_PRISM_QUESTION_BANK, selectQuadrilateralPrismAssessment } from './quadrilateralPrismQuestionBank'
import { RECTANGULAR_PRISM_QUESTION_BANK, selectRectangularPrismAssessment } from './rectangularPrismQuestionBank'
import { TRIANGULAR_PRISM_QUESTION_BANK, selectTriangularPrismAssessment } from './triangularPrismQuestionBank'
import { TRIANGULAR_PYRAMID_QUESTION_BANK, selectTriangularPyramidAssessment } from './triangularPyramidQuestionBank'
import { SQUARE_PYRAMID_QUESTION_BANK, selectSquarePyramidAssessment } from './squarePyramidQuestionBank'
import { CYLINDER_QUESTION_BANK, selectCylinderAssessment } from './cylinderQuestionBank'
import { CONE_QUESTION_BANK, selectConeAssessment } from './coneQuestionBank'
import { SPHERE_QUESTION_BANK, selectSphereAssessment } from './sphereQuestionBank'

type CuratedLessonAssessmentSelector = (random?: () => number) => AssessmentQuestion[]

const CURATED_LESSON_ASSESSMENTS: Record<string, CuratedLessonAssessmentSelector> = {
  cube: selectCubeAssessment,
  rectangular_prism: selectRectangularPrismAssessment,
  triangular_prism: selectTriangularPrismAssessment,
  quadrilateral_prism: selectQuadrilateralPrismAssessment,
  triangular_pyramid: selectTriangularPyramidAssessment,
  square_pyramid: selectSquarePyramidAssessment,
  cylinder: selectCylinderAssessment,
  cone: selectConeAssessment,
  sphere: selectSphereAssessment,
}

const CURATED_QUESTION_BANKS: Record<string, readonly AssessmentQuestion[]> = {
  cube: CUBE_QUESTION_BANK,
  rectangular_prism: RECTANGULAR_PRISM_QUESTION_BANK,
  triangular_prism: TRIANGULAR_PRISM_QUESTION_BANK,
  quadrilateral_prism: QUADRILATERAL_PRISM_QUESTION_BANK,
  triangular_pyramid: TRIANGULAR_PYRAMID_QUESTION_BANK,
  square_pyramid: SQUARE_PYRAMID_QUESTION_BANK,
  cylinder: CYLINDER_QUESTION_BANK,
  cone: CONE_QUESTION_BANK,
  sphere: SPHERE_QUESTION_BANK,
}

const DIFFICULTIES: QuestionDifficulty[] = ['easy', 'medium', 'hard']
const EXAM_DIFFICULTY_WEIGHTS: Record<ClassroomExamDifficulty, Record<QuestionDifficulty, number>> = {
  easy: { easy: 0.6, medium: 0.3, hard: 0.1 },
  medium: { easy: 0.3, medium: 0.5, hard: 0.2 },
  hard: { easy: 0.2, medium: 0.4, hard: 0.4 },
}

function shuffled<T>(values: readonly T[], random: () => number): T[] {
  const next = [...values]
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1))
    ;[next[index], next[swapIndex]] = [next[swapIndex]!, next[index]!]
  }
  return next
}

function shuffledOptions(options: AssessmentQuestion['options'], random: () => number): AssessmentQuestion['options'] {
  if (!options) return undefined
  return shuffled<string | MatchingPair>(options, random) as string[] | MatchingPair[]
}

function difficultyTargets(questionCount: number, difficulty: ClassroomExamDifficulty) {
  const weighted = DIFFICULTIES.map((level) => {
    const exact = EXAM_DIFFICULTY_WEIGHTS[difficulty][level] * questionCount
    return { level, count: Math.floor(exact), remainder: exact - Math.floor(exact) }
  })
  let remaining = questionCount - weighted.reduce((sum, item) => sum + item.count, 0)
  for (const item of [...weighted].sort((left, right) => right.remainder - left.remainder)) {
    if (remaining <= 0) break
    item.count += 1
    remaining -= 1
  }
  return Object.fromEntries(weighted.map((item) => [item.level, item.count])) as Record<QuestionDifficulty, number>
}

function takeBalanced(input: {
  shapeKeys: string[]
  difficulty?: QuestionDifficulty
  count: number
  selectedIds: Set<string>
  random: () => number
}) {
  const groups = shuffled(input.shapeKeys.map((shapeKey) => ({
    shapeKey,
    questions: shuffled((CURATED_QUESTION_BANKS[shapeKey] ?? []).filter((question) => (
      !input.selectedIds.has(question.id)
      && (!input.difficulty || question.difficulty === input.difficulty)
    )), input.random),
  })).filter((group) => group.questions.length > 0), input.random)
  const selected: AssessmentQuestion[] = []
  while (selected.length < input.count) {
    let added = false
    for (const group of groups) {
      const question = group.questions.shift()
      if (!question) continue
      input.selectedIds.add(question.id)
      selected.push(question)
      added = true
      if (selected.length >= input.count) break
    }
    if (!added) break
  }
  return selected
}

export function selectCuratedLessonAssessment(
  shapeKey: string,
  random: () => number = Math.random,
): AssessmentQuestion[] | null {
  return CURATED_LESSON_ASSESSMENTS[shapeKey]?.(random) ?? null
}

export function curatedAssessmentCapacity(shapeKeys: string[]) {
  const uniqueShapeKeys = [...new Set(shapeKeys)]
  const questions = uniqueShapeKeys.flatMap((shapeKey) => [...(CURATED_QUESTION_BANKS[shapeKey] ?? [])])
  return {
    total: questions.length,
    byDifficulty: Object.fromEntries(DIFFICULTIES.map((difficulty) => [
      difficulty,
      questions.filter((question) => question.difficulty === difficulty).length,
    ])) as Record<QuestionDifficulty, number>,
  }
}

export function selectCuratedClassroomExamAssessment(input: {
  shapeKeys: string[]
  questionCount: number
  difficulty: ClassroomExamDifficulty
  random?: () => number
}): AssessmentQuestion[] | null {
  const random = input.random ?? Math.random
  const shapeKeys = [...new Set(input.shapeKeys)].filter((shapeKey) => Boolean(CURATED_QUESTION_BANKS[shapeKey]))
  const capacity = curatedAssessmentCapacity(shapeKeys)
  if (shapeKeys.length === 0 || input.questionCount < 1 || input.questionCount > capacity.total) return null

  const selectedIds = new Set<string>()
  const selected: AssessmentQuestion[] = []
  const targets = difficultyTargets(input.questionCount, input.difficulty)
  for (const difficulty of DIFFICULTIES) {
    selected.push(...takeBalanced({
      shapeKeys,
      difficulty,
      count: targets[difficulty],
      selectedIds,
      random,
    }))
  }
  if (selected.length < input.questionCount) {
    selected.push(...takeBalanced({
      shapeKeys,
      count: input.questionCount - selected.length,
      selectedIds,
      random,
    }))
  }
  if (selected.length !== input.questionCount) return null
  return shuffled(selected, random).map((question) => ({
    ...question,
    options: shuffledOptions(question.options, random),
  }))
}
