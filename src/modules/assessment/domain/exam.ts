import { z } from 'zod'

export type ClassroomExamDifficulty = 'easy' | 'medium' | 'hard'

export const classroomExamLevelSchema = z.enum(['nhận biết', 'thông hiểu', 'vận dụng'])
export const classroomExamCategorySchema = z.enum(['elements', 'surface_area', 'volume'])

export const createClassroomExamSchema = z.object({
  title: z.string().trim().min(3).max(160),
  instructions: z.string().trim().max(1000).optional().nullable(),
  shapeKeys: z.array(z.string().trim().min(1).max(80)).min(1).max(9),
  questionCount: z.number().int().min(5).max(40),
  personalQuestionIds: z.array(z.string().uuid()).max(40).default([]),
  teacherLevel: classroomExamLevelSchema.optional(),
  teacherCategory: classroomExamCategorySchema.optional(),
  openAt: z.number().int().positive(),
  closeAt: z.number().int().positive(),
  durationMinutes: z.number().int().min(5).max(180),
  resultDetailLevel: z.enum(['score_only', 'full_review']).default('full_review'),
}).superRefine((value, context) => {
  if (value.closeAt <= value.openAt) context.addIssue({ code: 'custom', path: ['closeAt'], message: 'Thời gian đóng phải sau thời gian mở.' })
  if (value.personalQuestionIds.length > value.questionCount || new Set(value.personalQuestionIds).size !== value.personalQuestionIds.length) {
    context.addIssue({ code: 'custom', path: ['personalQuestionIds'], message: 'Danh sách câu riêng không hợp lệ.' })
  }
})

export type CreateClassroomExam = z.infer<typeof createClassroomExamSchema>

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
