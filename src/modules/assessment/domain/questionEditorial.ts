import { z } from 'zod'

export const editableQuestionDraftSchema = z.object({
  shapeKey: z.enum(['cube', 'rectangular_prism', 'triangular_prism', 'quadrilateral_prism', 'triangular_pyramid', 'square_pyramid', 'cylinder', 'cone', 'sphere']),
  gradeLevel: z.union([z.literal(7), z.literal(8), z.literal(9)]),
  topic: z.enum(['recognition', 'objects', 'formulas', 'custom']),
  practiceTopicCode: z.enum(['fundamentals', 'structure', 'spatial', 'formula', 'direct_calculation', 'inverse_calculation', 'units_estimation', 'real_world', 'reasoning']),
  questionType: z.enum(['choice', 'choice_blank']),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  prompt: z.string().trim().max(1200),
  options: z.array(z.string().trim().max(300)).length(4),
  answerIndex: z.number().int().min(0).max(3),
  explanation: z.string().trim().max(3000),
  hint: z.string().trim().max(1200).default(''),
})

export const editableQuestionSchema = editableQuestionDraftSchema.superRefine((value, context) => {
  if (value.prompt.length < 3) context.addIssue({ code: 'custom', path: ['prompt'], message: 'Đề bài cần ít nhất 3 ký tự.' })
  if (value.explanation.length < 3) context.addIssue({ code: 'custom', path: ['explanation'], message: 'Cần bổ sung lời giải.' })
  if (value.options.some((option) => !option)) context.addIssue({ code: 'custom', path: ['options'], message: 'Cần nhập đủ bốn lựa chọn.' })
  if (new Set(value.options.map((option) => option.toLocaleLowerCase('vi'))).size !== 4) {
    context.addIssue({ code: 'custom', path: ['options'], message: 'Bốn lựa chọn phải khác nhau.' })
  }
  const blanks = value.prompt.match(/\[\[blank\]\]/g)?.length ?? 0
  if (blanks !== (value.questionType === 'choice_blank' ? 1 : 0)) {
    context.addIssue({ code: 'custom', path: ['prompt'], message: 'Dạng điền khuyết cần đúng một [[blank]]; dạng thường không dùng ký hiệu này.' })
  }
})

export type EditableQuestion = z.infer<typeof editableQuestionSchema>
