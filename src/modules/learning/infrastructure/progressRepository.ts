import { and, desc, eq } from 'drizzle-orm'
import { db, isDbConfigured } from '@/db/client'
import { studentLessonProgress, type StudentLessonProgressRow } from '@/db/schema'
import {
  lessonProgressContextKey,
  lessonResumeHref,
  type LessonProgressDto,
  type ValidatedLessonProgress,
} from '../domain/progress'

function parseCompletedStepIds(value: string): string[] {
  try {
    const parsed = JSON.parse(value) as unknown
    return Array.isArray(parsed) && parsed.every((stepId) => typeof stepId === 'string') ? parsed : []
  } catch {
    return []
  }
}

export function toLessonProgressDto(row: StudentLessonProgressRow): LessonProgressDto {
  return {
    id: row.id,
    lessonKey: row.lessonKey,
    assignmentId: row.assignmentId,
    lessonRevision: row.lessonRevision,
    currentStepId: row.currentStepId,
    completedStepIds: parseCompletedStepIds(row.completedStepIds),
    status: row.status === 'completed' ? 'completed' : 'in_progress',
    percent: row.percent,
    lastActivityAt: row.lastActivityAt,
    completedAt: row.completedAt,
    resumeHref: lessonResumeHref({
      lessonKey: row.lessonKey,
      currentStepId: row.currentStepId,
      assignmentId: row.assignmentId,
    }),
  }
}

export async function findLessonProgress(input: {
  studentId: string
  lessonKey: string
  assignmentId?: string | null
}): Promise<StudentLessonProgressRow | null> {
  if (!isDbConfigured()) throw new Error('Database chưa cấu hình.')
  const [row] = await db.select().from(studentLessonProgress).where(and(
    eq(studentLessonProgress.studentId, input.studentId),
    eq(studentLessonProgress.lessonKey, input.lessonKey),
    eq(studentLessonProgress.contextKey, lessonProgressContextKey(input.assignmentId)),
  )).limit(1)
  return row ?? null
}

export async function findLatestLessonProgress(studentId: string): Promise<StudentLessonProgressRow | null> {
  if (!isDbConfigured()) throw new Error('Database chưa cấu hình.')
  const [row] = await db.select().from(studentLessonProgress)
    .where(eq(studentLessonProgress.studentId, studentId))
    .orderBy(desc(studentLessonProgress.lastActivityAt))
    .limit(1)
  return row ?? null
}

export async function saveLessonProgress(
  studentId: string,
  progress: ValidatedLessonProgress,
): Promise<StudentLessonProgressRow> {
  if (!isDbConfigured()) throw new Error('Database chưa cấu hình.')
  const contextKey = lessonProgressContextKey(progress.assignmentId)
  const existing = await findLessonProgress({
    studentId,
    lessonKey: progress.lessonKey,
    assignmentId: progress.assignmentId,
  })
  const now = Math.floor(Date.now() / 1000)
  const values = {
    id: existing?.id ?? crypto.randomUUID(),
    studentId,
    lessonKey: progress.lessonKey,
    contextKey,
    assignmentId: progress.assignmentId,
    lessonRevision: progress.lessonRevision,
    currentStepId: progress.currentStepId,
    completedStepIds: JSON.stringify(progress.completedStepIds),
    status: progress.status,
    percent: progress.percent,
    lastActivityAt: now,
    completedAt: progress.status === 'completed' ? (existing?.completedAt ?? now) : null,
    updatedAt: now,
  }

  await db.insert(studentLessonProgress).values(values).onConflictDoUpdate({
    target: [studentLessonProgress.studentId, studentLessonProgress.lessonKey, studentLessonProgress.contextKey],
    set: {
      assignmentId: values.assignmentId,
      lessonRevision: values.lessonRevision,
      currentStepId: values.currentStepId,
      completedStepIds: values.completedStepIds,
      status: values.status,
      percent: values.percent,
      lastActivityAt: values.lastActivityAt,
      completedAt: values.completedAt,
      updatedAt: values.updatedAt,
    },
  })

  const saved = await findLessonProgress({
    studentId,
    lessonKey: progress.lessonKey,
    assignmentId: progress.assignmentId,
  })
  if (!saved) throw new Error('Không đọc lại được tiến độ vừa lưu.')
  return saved
}
