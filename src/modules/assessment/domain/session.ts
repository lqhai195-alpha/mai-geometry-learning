import { z } from 'zod'
import { exerciseSourceSchema, gradedTopicSchema, type AssessmentQuestion } from './question'

const practiceTopicCodeSchema = z.enum([
  'fundamentals', 'structure', 'spatial', 'formula', 'direct_calculation',
  'inverse_calculation', 'units_estimation', 'real_world', 'reasoning',
])
const questionDifficultySchema = z.enum(['easy', 'medium', 'hard'])
const teacherLevelSchema = z.enum(['nhận biết', 'thông hiểu', 'vận dụng'])
const teacherCategorySchema = z.enum(['elements', 'surface_area', 'volume'])

export const assessmentBlueprintSchema = z.enum(['standard', 'self-practice-standard-10-v1', 'formula-discovery'])
export type AssessmentBlueprint = z.infer<typeof assessmentBlueprintSchema>

export const assessmentSessionStartSchema = z.object({
  shapeKey: z.string().trim().min(1).max(80),
  source: exerciseSourceSchema,
  blueprint: assessmentBlueprintSchema.default('standard'),
  assignmentId: z.string().uuid().optional().nullable(),
  exerciseId: z.string().uuid().optional().nullable(),
  remediationTopic: gradedTopicSchema.optional(),
  practiceTopicCode: practiceTopicCodeSchema.optional(),
  teacherLevel: teacherLevelSchema.optional(),
  teacherCategory: teacherCategorySchema.optional(),
  difficulty: questionDifficultySchema.optional(),
  excludeQuestionIds: z.array(z.string().min(1).max(120)).max(50).default([]),
}).superRefine((value, context) => {
  if (value.source !== 'self_practice' && (value.teacherLevel || value.teacherCategory)) {
    context.addIssue({
      code: 'custom',
      path: ['teacherLevel'],
      message: 'Bộ lọc loại/dạng chỉ dùng cho tự luyện.',
    })
  }
  if (value.source === 'teacher_exercise' && !value.exerciseId) {
    context.addIssue({
      code: 'custom',
      path: ['exerciseId'],
      message: 'Bài giáo viên cần mã bài tập cụ thể.',
    })
  }
  if (value.source !== 'teacher_exercise' && value.exerciseId) {
    context.addIssue({
      code: 'custom',
      path: ['exerciseId'],
      message: 'Mã bài tập giáo viên không hợp lệ với nguồn đã chọn.',
    })
  }
})

export const assessmentSubmissionSchema = z.object({
  sessionId: z.string().uuid(),
  answers: z.record(z.string().min(1).max(120), z.union([
    z.string().max(2000),
    z.record(z.string().max(160), z.string().max(160)),
  ])).refine((answers) => JSON.stringify(answers).length <= 30_000, 'Payload quá lớn.'),
  selfAssessment: z.string().max(120).optional().nullable(),
})

export const assessmentDraftSchema = z.object({
  answers: z.record(z.string().min(1).max(120), z.union([
    z.string().max(2000),
    z.record(z.string().max(160), z.string().max(160)),
  ])).refine((answers) => JSON.stringify(answers).length <= 30_000, 'Payload quá lớn.'),
  currentQuestionId: z.string().min(1).max(120).optional().nullable(),
  revision: z.number().int().min(0),
})

export type AssessmentSessionSnapshot = {
  version: 1
  questions: AssessmentQuestion[]
}

export function serializeAssessmentSnapshot(questions: AssessmentQuestion[]) {
  return JSON.stringify({ version: 1, questions } satisfies AssessmentSessionSnapshot)
}

export function parseAssessmentSnapshot(value: string): AssessmentSessionSnapshot | null {
  try {
    const parsed = JSON.parse(value) as Partial<AssessmentSessionSnapshot>
    if (parsed.version !== 1 || !Array.isArray(parsed.questions)) return null
    return parsed as AssessmentSessionSnapshot
  } catch {
    return null
  }
}

export function getAssessmentSessionState(input: {
  source?: string
  status: string
  expiresAt: number
  deadlineAt?: number | null
  now: number
}) {
  if (input.status === 'submitted') return 'submitted' as const
  if (input.status === 'auto_submitted') return 'submitted' as const
  if (input.status !== 'active') return 'invalid' as const
  if (input.source === 'self_practice') return 'active' as const
  const effectiveDeadline = input.deadlineAt ?? input.expiresAt
  if (effectiveDeadline <= input.now) return 'expired' as const
  return 'active' as const
}

export function getAssessmentSessionAccess(input: {
  ownerStudentId: string
  requestingStudentId: string
  source?: string
  status: string
  expiresAt: number
  deadlineAt?: number | null
  now: number
}) {
  if (input.ownerStudentId !== input.requestingStudentId) return 'not_found' as const
  return getAssessmentSessionState(input)
}

export function assessmentUnitKey(input: {
  source: string
  shapeKey: string
  assignmentId?: string | null
  classroomExamId?: string | null
  exerciseId?: string | null
  remediationTopic?: string | null
  practiceTopicCode?: string | null
  teacherLevel?: string | null
  teacherCategory?: string | null
  difficulty?: string | null
}) {
  if (input.classroomExamId) return `classroom_exam:${input.classroomExamId}`
  if (input.assignmentId) return `assignment:${input.assignmentId}`
  if (input.exerciseId) return `teacher_exercise:${input.exerciseId}`
  if (input.source === 'remediation') return `remediation:${input.shapeKey}:${input.remediationTopic ?? 'mixed'}`
  if (input.source === 'self_practice') {
    const base = `self_practice:${input.shapeKey}:${input.practiceTopicCode ?? 'all'}:${input.difficulty ?? 'balanced'}`
    return input.teacherLevel || input.teacherCategory
      ? `${base}:${input.teacherLevel ?? 'all'}:${input.teacherCategory ?? 'all'}`
      : base
  }
  return `${input.source}:${input.shapeKey}`
}
