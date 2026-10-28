import { z } from 'zod'
import type { MatchingPair } from '@/lib/geo-ai/practice/matching'

export const gradedTopicSchema = z.enum(['recognition', 'objects', 'formulas', 'matching', 'custom'])
export const exerciseSourceSchema = z.enum([
  'lesson_practice',
  'self_practice',
  'classroom_exam',
  'teacher_exercise',
  'remediation',
])

export type GradedTopic = z.infer<typeof gradedTopicSchema>
export type ExerciseSource = z.infer<typeof exerciseSourceSchema>
export type QuestionType = 'choice' | 'choice_blank' | 'blank' | 'matching'
export type QuestionDifficulty = 'easy' | 'medium' | 'hard'
export type TeacherQuestionLevel = 'nhận biết' | 'thông hiểu' | 'vận dụng'
export type TeacherQuestionCategory = 'elements' | 'surface_area' | 'volume'
export type AssessmentSkill = 'recognition' | 'structure' | 'formula' | 'calculation' | 'application' | 'reasoning'
export type PracticeTopicCode =
  | 'fundamentals'
  | 'structure'
  | 'spatial'
  | 'formula'
  | 'direct_calculation'
  | 'inverse_calculation'
  | 'units_estimation'
  | 'real_world'
  | 'reasoning'
export type CognitiveLevel = 'remember' | 'understand' | 'apply' | 'analyze'
export type QuestionVisualType = 'text' | 'svg' | 'photo' | 'mixed'

export type AnswerValue = string | Record<string, string>

export interface AssessmentQuestion {
  id: string
  type: QuestionType
  topic: GradedTopic
  prompt: string
  answer: string
  options?: string[] | MatchingPair[]
  hint?: string | null
  explanation?: string | null
  difficulty?: QuestionDifficulty
  skill?: AssessmentSkill
  shapeKey?: string
  canonicalKey?: string
  variantFamilyId?: string
  skillCode?: string
  subtopicCode?: string
  practiceTopicCode?: PracticeTopicCode
  cognitiveLevel?: CognitiveLevel
  visualType?: QuestionVisualType
  contextType?: 'abstract' | 'school' | 'daily_life' | 'technical' | 'architecture' | 'nature'
  gradeLevel?: 7 | 8 | 9
  correctOptionId?: string
  answerSpec?: Record<string, unknown> | null
  assetSpec?: Record<string, unknown> | null
  sourceKind?: string
  sourceFile?: string | null
  sourcePage?: number | null
  sourceItemNo?: string | null
  status?: 'draft' | 'needs_review' | 'published' | 'archived'
  isAiGenerated?: boolean
}

export interface PublicAssessmentQuestion {
  id: string
  type: QuestionType
  topic: GradedTopic
  prompt: string
  options?: string[]
  matching?: {
    left: string[]
    choices: string[]
  }
  assetSpec?: Record<string, unknown> | null
  hint?: string | null
}

export interface AssessmentResult {
  score: number
  total: number
  weakTopics: GradedTopic[]
  weakPracticeTopics: PracticeTopicCode[]
  weakTeacherCategories: Array<'elements' | 'surface_area' | 'volume'>
  weakTeacherLevels: Array<'nhận biết' | 'thông hiểu' | 'vận dụng'>
  feedback: Array<{
    questionId: string
    correct: boolean
    selectedAnswer?: string
    expectedAnswer?: string
    explanation?: string | null
    misconceptionCode?: string | null
    feedbackMessage?: string | null
  }>
}
