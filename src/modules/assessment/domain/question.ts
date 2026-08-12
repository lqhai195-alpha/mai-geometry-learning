import { z } from 'zod'
import type { MatchingPair } from '@/lib/geo-ai/practice/matching'

export const gradedTopicSchema = z.enum(['recognition', 'objects', 'formulas', 'matching', 'custom'])
export const exerciseSourceSchema = z.enum(['lesson_practice', 'teacher_exercise', 'remediation'])

export type GradedTopic = z.infer<typeof gradedTopicSchema>
export type ExerciseSource = z.infer<typeof exerciseSourceSchema>
export type QuestionType = 'choice' | 'blank' | 'matching'

export type AnswerValue = string | Record<string, string>

export interface AssessmentQuestion {
  id: string
  type: QuestionType
  topic: GradedTopic
  answer: string
  options?: string[] | MatchingPair[]
  explanation?: string | null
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
