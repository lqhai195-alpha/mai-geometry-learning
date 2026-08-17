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
export type QuestionType = 'choice' | 'blank' | 'matching'
export type QuestionDifficulty = 'easy' | 'medium' | 'hard'
export type AssessmentSkill = 'recognition' | 'structure' | 'formula' | 'calculation' | 'application' | 'reasoning'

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
  hint?: string | null
}

export interface AssessmentResult {
  score: number
  total: number
  weakTopics: GradedTopic[]
  feedback: Array<{
    questionId: string
    correct: boolean
    expectedAnswer?: string
    explanation?: string | null
  }>
}
