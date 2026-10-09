import { NextResponse } from 'next/server'
import { db, isDbConfigured } from '@/db/client'
import { requireLearningRole } from '@/lib/learningAuth'
import { getCoreLesson } from '@/modules/curriculum/application/getLesson'
import { legacyCurriculumAdapter } from '@/modules/curriculum/infrastructure/legacyCurriculumAdapter'
import { studentCanAccessAssignment } from '@/modules/classroom/infrastructure/studentAssignmentAccess'
import {
  lessonProgressQuerySchema,
  lessonProgressUpdateSchema,
  adaptLessonProgressRevision,
  canAdvanceLessonProgress,
  validateLessonProgress,
} from '@/modules/learning/domain/progress'
import {
  findLatestLessonProgress,
  findLessonProgress,
  saveLessonProgress,
  toLessonProgressDto,
} from '@/modules/learning/infrastructure/progressRepository'

export const runtime = 'nodejs'

async function requireStudent() {
  if (!isDbConfigured()) return { ok: false as const, response: NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 }) }
  const auth = await requireLearningRole('student')
  if (!auth.ok) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: 'Chỉ học sinh mới có tiến độ bài học.' }, { status: auth.status }),
    }
  }
  return { ok: true as const, session: auth.session }
}

export async function GET(request: Request) {
  const auth = await requireStudent()
  if (!auth.ok) return auth.response
  const url = new URL(request.url)
  const parsed = lessonProgressQuerySchema.safeParse({
    lessonKey: url.searchParams.get('lessonKey') || undefined,
    assignmentId: url.searchParams.get('assignmentId') || undefined,
  })
  if (!parsed.success) return NextResponse.json({ error: 'Yêu cầu tiến độ không hợp lệ.' }, { status: 400 })
  if (parsed.data.assignmentId && !parsed.data.lessonKey) {
    return NextResponse.json({ error: 'Cần chỉ rõ bài học của bài được giao.' }, { status: 400 })
  }
  if (parsed.data.lessonKey && !getCoreLesson(legacyCurriculumAdapter, parsed.data.lessonKey)) {
    return NextResponse.json({ error: 'Không tìm thấy bài học.' }, { status: 404 })
  }
  if (parsed.data.assignmentId && !await studentCanAccessAssignment({
    studentId: auth.session.id,
    assignmentId: parsed.data.assignmentId,
    lessonKey: parsed.data.lessonKey!,
  })) {
    return NextResponse.json({ error: 'Bài giao không thuộc tài khoản học sinh này.' }, { status: 403 })
  }

  const row = parsed.data.lessonKey
    ? await findLessonProgress({
        studentId: auth.session.id,
        lessonKey: parsed.data.lessonKey,
        assignmentId: parsed.data.assignmentId ?? null,
      })
    : await findLatestLessonProgress(auth.session.id)
  if (!row) return NextResponse.json({ progress: null })
  const progress = toLessonProgressDto(row)
  const progressLesson = getCoreLesson(legacyCurriculumAdapter, progress.lessonKey)
  return NextResponse.json({
    progress: progressLesson ? adaptLessonProgressRevision(progressLesson, progress) ?? progress : progress,
  })
}

export async function PATCH(request: Request) {
  const auth = await requireStudent()
  if (!auth.ok) return auth.response
  const parsed = lessonProgressUpdateSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Tiến độ bài học không hợp lệ.' }, { status: 400 })

  const lesson = getCoreLesson(legacyCurriculumAdapter, parsed.data.lessonKey)
  if (!lesson) return NextResponse.json({ error: 'Không tìm thấy bài học.' }, { status: 404 })
  if (parsed.data.assignmentId && !await studentCanAccessAssignment({
    studentId: auth.session.id,
    assignmentId: parsed.data.assignmentId,
    lessonKey: parsed.data.lessonKey,
  })) {
    return NextResponse.json({ error: 'Bài giao không thuộc tài khoản học sinh này.' }, { status: 403 })
  }

  const compatibleInput = adaptLessonProgressRevision(lesson, parsed.data)
  const validated = compatibleInput
    ? validateLessonProgress(lesson, compatibleInput)
    : { ok: false as const, reason: 'revision_mismatch' as const }
  if (!validated.ok) {
    const status = validated.reason === 'revision_mismatch' ? 409 : 400
    return NextResponse.json({
      error: validated.reason === 'revision_mismatch'
        ? 'Bài học đã có phiên bản mới. Hãy tải lại trước khi tiếp tục.'
        : 'Tiến độ bài học không hợp lệ.',
      code: validated.reason.toUpperCase(),
    }, { status })
  }

  const existing = await findLessonProgress({
    studentId: auth.session.id,
    lessonKey: parsed.data.lessonKey,
    assignmentId: parsed.data.assignmentId ?? null,
  })
  let previousCompletedStepIds: string[] = []
  if (existing) {
    try {
      const parsedCompleted = JSON.parse(existing.completedStepIds) as unknown
      if (Array.isArray(parsedCompleted) && parsedCompleted.every((stepId) => typeof stepId === 'string')) {
        previousCompletedStepIds = parsedCompleted
      }
    } catch {
      return NextResponse.json({ error: 'Tiến độ đã lưu bị lỗi dữ liệu.' }, { status: 409 })
    }
  }
  if (!canAdvanceLessonProgress({
    previousCompletedStepIds,
    nextCompletedStepIds: validated.value.completedStepIds,
    lessonStepIds: lesson.steps.map((step) => step.id),
  })) {
    return NextResponse.json({
      error: 'Mỗi lần chỉ có thể ghi nhận thêm một bước và không thể xóa tiến độ đã lưu.',
      code: 'INVALID_PROGRESS_TRANSITION',
    }, { status: 409 })
  }

  const saved = await saveLessonProgress(auth.session.id, validated.value)
  return NextResponse.json({ progress: toLessonProgressDto(saved) })
}
