import type { CoreLessonKey } from '@/modules/curriculum/domain/lesson'

export type ManagedStudentRow = {
  id: string
  name: string
  username: string
  status: string
  mustChangePassword: boolean
  teacherId: string | null
  teacherName: string | null
  classroom: {
    id: string
    name: string
    gradeLevel: number | null
    academicYearLabel: string | null
  } | null
  completedQuizCount: number
  averageScore10: number | null
  completedExamCount: number
  examAverageScore10: number | null
}

export type ManagedClassroomOption = {
  id: string
  name: string
  gradeLevel: number | null
  status: string
  currentTeacherId: string | null
  activeStudentCount?: number
}

export type ManagedTeacherOption = {
  id: string
  name: string
  status: string
}

export type AnalyticsClassroom = {
  classroomId: string
  classroomName: string
  gradeLevel: number | null
  academicYearLabel: string | null
}

export type AttemptSummary = {
  attemptCount: number
  latestScore: number | null
  latestTotal: number | null
  latestScore10: number | null
  bestScore10: number | null
  latestAt: number | null
}

export type TopicAnalyticsRow = {
  studentId: string
  name: string
  username: string
  teacherId: string | null
  classroom: AnalyticsClassroom | null
  progress: { percent: number; status: string; currentStepId: string; lastActivityAt: number } | null
  practice: AttemptSummary
}

export type PracticeAnalyticsRow = {
  studentId: string
  name: string
  username: string
  teacherId: string | null
  classroom: AnalyticsClassroom | null
  practice: AttemptSummary
}

export type PracticeHistory = {
  student: { id: string; name: string; username: string }
  attempts: Array<{ id: string; shapeKey: string; score: number; total: number; createdAt: number }>
}

export const MANAGEMENT_LESSON_OPTIONS: Array<{ key: CoreLessonKey; label: string; grade: number }> = [
  { key: 'rectangular_prism', label: 'Hình hộp chữ nhật', grade: 7 },
  { key: 'cube', label: 'Hình lập phương', grade: 7 },
  { key: 'triangular_prism', label: 'Lăng trụ đứng tam giác', grade: 7 },
  { key: 'quadrilateral_prism', label: 'Lăng trụ đứng tứ giác', grade: 7 },
  { key: 'triangular_pyramid', label: 'Hình chóp tam giác', grade: 8 },
  { key: 'square_pyramid', label: 'Hình chóp tứ giác đều', grade: 8 },
  { key: 'cylinder', label: 'Hình trụ', grade: 9 },
  { key: 'cone', label: 'Hình nón', grade: 9 },
  { key: 'sphere', label: 'Hình cầu', grade: 9 },
]

export function compareVietnamese(left: string, right: string) {
  return left.localeCompare(right, 'vi-VN', { sensitivity: 'base' })
}

export function formatManagementScore(value: number | null) {
  return value === null
    ? '—'
    : `${value.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}/10`
}

export function formatManagementMoment(timestamp: number | null) {
  if (!timestamp) return 'Chưa có hoạt động'
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
    .format(new Date(timestamp * 1000))
}

export function formatAttemptScore(attempt: AttemptSummary) {
  return attempt.latestScore === null || attempt.latestTotal === null
    ? '—'
    : `${attempt.latestScore}/${attempt.latestTotal}`
}
