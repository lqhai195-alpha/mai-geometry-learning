import { z } from 'zod'

export const classroomExamDifficultySchema = z.enum(['easy', 'medium', 'hard'])
export type ClassroomExamDifficulty = z.infer<typeof classroomExamDifficultySchema>

export const createClassroomExamSchema = z.object({
  title: z.string().trim().min(3).max(160),
  instructions: z.string().trim().max(1000).optional().nullable(),
  shapeKeys: z.array(z.string().trim().min(1).max(80)).min(1).max(9),
  questionCount: z.number().int().min(5).max(40),
  difficulty: classroomExamDifficultySchema.default('medium'),
  openAt: z.number().int().positive(),
  closeAt: z.number().int().positive(),
  durationMinutes: z.number().int().min(5).max(180),
  resultDetailLevel: z.enum(['score_only', 'full_review']).default('full_review'),
}).superRefine((value, context) => {
  if (value.closeAt <= value.openAt) context.addIssue({ code: 'custom', path: ['closeAt'], message: 'Thời gian đóng phải sau thời gian mở.' })
})

export function parseClassroomExamShapeKeys(value: string | null | undefined, fallbackShapeKey: string) {
  if (!value) return [fallbackShapeKey]
  try {
    const parsed = JSON.parse(value) as unknown
    if (!Array.isArray(parsed)) return [fallbackShapeKey]
    const shapeKeys = [...new Set(parsed.filter((item): item is string => typeof item === 'string' && item.length > 0))]
    return shapeKeys.length > 0 ? shapeKeys : [fallbackShapeKey]
  } catch {
    return [fallbackShapeKey]
  }
}

export function classroomExamEffectiveStatus(input: {
  status: string
  openAt: number
  closeAt: number
  now: number
}) {
  if (input.status === 'archived') return 'archived' as const
  if (input.status === 'results_published') return 'results_published' as const
  if (input.status === 'cancelled') return 'cancelled' as const
  if (input.now >= input.closeAt) return 'closed' as const
  if (input.now >= input.openAt) return 'open' as const
  return 'scheduled' as const
}

export function examAttemptDeadline(input: {
  startedAt: number
  durationSeconds: number
  closeAt: number
}) {
  return Math.min(input.startedAt + input.durationSeconds, input.closeAt)
}
