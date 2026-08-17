import type { LessonBand } from '@/modules/curriculum/domain/lesson'
import {
  summarizeLatestPracticeAttempts,
  type PracticeAttempt,
} from '@/modules/assessment/domain/practiceMetrics'

export type LearningRecordStatus = 'not_started' | 'in_progress' | 'completed'

export type LearningRecordLessonDefinition = {
  key: string
  title: string
  shortTitle: string
  band: LessonBand
}

export type LearningRecordProgressRow = {
  lessonKey: string
  contextKey: string
  status: string
  percent: number
  lastActivityAt: number
  completedAt: number | null
}

export type LearningRecordAttemptRow = PracticeAttempt & {
  weakTopics: string[]
  selfAssessment: string | null
}

export type LearningRecordAttempt = {
  id: string
  source: string
  attemptNumber: number
  score: number
  total: number
  score10: number
  weakTopics: string[]
  selfAssessment: string | null
  createdAt: number
}

export type LearningRecordLesson = LearningRecordLessonDefinition & {
  status: LearningRecordStatus
  percent: number
  lastActivityAt: number | null
  completedAt: number | null
  contexts: string[]
  practice: {
    attemptCount: number
    latestScore10: number | null
    bestScore10: number | null
    attempts: LearningRecordAttempt[]
  }
}

export type StudentLearningRecord = {
  studentId: string
  summary: {
    totalLessons: number
    completedLessons: number
    inProgressLessons: number
    mainAttemptCount: number
    completedQuizCount: number
    averageScore10: number | null
    bestScore10: number | null
    latestActivityAt: number | null
  }
  lessons: LearningRecordLesson[]
}

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10
}

function isLaterAttempt(candidate: LearningRecordAttemptRow, current: LearningRecordAttemptRow): boolean {
  return candidate.createdAt > current.createdAt
    || (candidate.createdAt === current.createdAt && candidate.id > current.id)
}

function buildAttempts(rows: LearningRecordAttemptRow[]): LearningRecordAttempt[] {
  const chronological = [...rows].sort((left, right) => (
    left.createdAt - right.createdAt || left.id.localeCompare(right.id)
  ))

  return chronological.map((row, index) => ({
    id: row.id,
    source: row.source,
    attemptNumber: index + 1,
    score: row.score,
    total: row.total,
    score10: roundOneDecimal(row.score / row.total * 10),
    weakTopics: row.weakTopics,
    selfAssessment: row.selfAssessment,
    createdAt: row.createdAt,
  })).reverse()
}

export function buildStudentLearningRecord(input: {
  studentId: string
  lessonDefinitions: LearningRecordLessonDefinition[]
  progressRows: LearningRecordProgressRow[]
  attemptRows: LearningRecordAttemptRow[]
}): StudentLearningRecord {
  const knownLessonKeys = new Set(input.lessonDefinitions.map((lesson) => lesson.key))
  const progressByLesson = new Map<string, LearningRecordProgressRow[]>()
  for (const row of input.progressRows) {
    if (!knownLessonKeys.has(row.lessonKey)) continue
    const rows = progressByLesson.get(row.lessonKey) ?? []
    rows.push(row)
    progressByLesson.set(row.lessonKey, rows)
  }

  const mainAttempts = input.attemptRows.filter((row) => (
    knownLessonKeys.has(row.shapeKey)
    && row.source !== 'remediation'
    && row.source !== 'classroom_exam'
    && row.total > 0
  ))
  const attemptsByLesson = new Map<string, LearningRecordAttemptRow[]>()
  for (const row of mainAttempts) {
    const rows = attemptsByLesson.get(row.shapeKey) ?? []
    rows.push(row)
    attemptsByLesson.set(row.shapeKey, rows)
  }

  const lessons = input.lessonDefinitions.map<LearningRecordLesson>((definition) => {
    const progressRows = progressByLesson.get(definition.key) ?? []
    const attemptRows = attemptsByLesson.get(definition.key) ?? []
    const completed = progressRows.some((row) => row.status === 'completed' || row.percent >= 100)
    const hasActivity = progressRows.length > 0 || attemptRows.length > 0
    const percent = progressRows.reduce((maximum, row) => Math.max(maximum, row.percent), 0)
    const latestProgressAt = progressRows.reduce<number | null>((latest, row) => (
      latest === null || row.lastActivityAt > latest ? row.lastActivityAt : latest
    ), null)
    const latestAttemptAt = attemptRows.reduce<number | null>((latest, row) => (
      latest === null || row.createdAt > latest ? row.createdAt : latest
    ), null)
    const latestAttempt = attemptRows.reduce<LearningRecordAttemptRow | null>((latest, row) => (
      !latest || isLaterAttempt(row, latest) ? row : latest
    ), null)
    const bestScore10 = attemptRows.length > 0
      ? roundOneDecimal(Math.max(...attemptRows.map((row) => row.score / row.total * 10)))
      : null

    return {
      ...definition,
      status: completed ? 'completed' : hasActivity ? 'in_progress' : 'not_started',
      percent,
      lastActivityAt: latestProgressAt === null
        ? latestAttemptAt
        : latestAttemptAt === null ? latestProgressAt : Math.max(latestProgressAt, latestAttemptAt),
      completedAt: progressRows.reduce<number | null>((latest, row) => (
        row.completedAt !== null && (latest === null || row.completedAt > latest) ? row.completedAt : latest
      ), null),
      contexts: Array.from(new Set(progressRows.map((row) => row.contextKey)), (context) => context),
      practice: {
        attemptCount: attemptRows.length,
        latestScore10: latestAttempt ? roundOneDecimal(latestAttempt.score / latestAttempt.total * 10) : null,
        bestScore10,
        attempts: buildAttempts(attemptRows),
      },
    }
  })

  const practiceSummary = summarizeLatestPracticeAttempts(mainAttempts).get(input.studentId)
  const latestProgressAt = input.progressRows.reduce<number | null>((latest, row) => (
    latest === null || row.lastActivityAt > latest ? row.lastActivityAt : latest
  ), null)
  const latestSubmissionAt = input.attemptRows.reduce<number | null>((latest, row) => (
    latest === null || row.createdAt > latest ? row.createdAt : latest
  ), null)

  return {
    studentId: input.studentId,
    summary: {
      totalLessons: lessons.length,
      completedLessons: lessons.filter((lesson) => lesson.status === 'completed').length,
      inProgressLessons: lessons.filter((lesson) => lesson.status === 'in_progress').length,
      mainAttemptCount: mainAttempts.length,
      completedQuizCount: practiceSummary?.completedQuizCount ?? 0,
      averageScore10: practiceSummary?.averageScore10 ?? null,
      bestScore10: practiceSummary?.bestScore10 ?? null,
      latestActivityAt: latestProgressAt === null
        ? latestSubmissionAt
        : latestSubmissionAt === null ? latestProgressAt : Math.max(latestProgressAt, latestSubmissionAt),
    },
    lessons,
  }
}
