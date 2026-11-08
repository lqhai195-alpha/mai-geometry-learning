import type { CoreLessonSummary } from '@/modules/curriculum/domain/lesson'
import type { LearningDashboardData } from '@/modules/classroom/domain/models'
import { orderLearningPathLessons } from '@/modules/curriculum/domain/learningPath'

export interface DashboardData {
  dashboard: LearningDashboardData
  lessons: CoreLessonSummary[]
  nextExam: { id: string; title: string; instructions: string | null; status: 'open' | 'scheduled'; openAt: number } | null
  examsLoadFailed: boolean
}

type DashboardFetcher = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>

export async function loadDashboardData(fetcher: DashboardFetcher = fetch): Promise<DashboardData> {
  const [dashboardResponse, curriculumResponse] = await Promise.all([
    fetcher('/api/dashboard', { cache: 'no-store' }),
    fetcher('/api/curriculum/lessons', { cache: 'no-store' }),
  ])
  const [dashboardData, curriculumData] = await Promise.all([
    dashboardResponse.json(),
    curriculumResponse.json(),
  ]) as [
    { dashboard?: LearningDashboardData; error?: string },
    { lessons?: CoreLessonSummary[]; error?: string },
  ]

  if (!dashboardResponse.ok) throw new Error(dashboardData.error ?? 'Không tải được không gian học tập.')
  if (!curriculumResponse.ok) throw new Error(curriculumData.error ?? 'Không tải được bài học.')

  let nextExam: DashboardData['nextExam'] = null
  let examsLoadFailed = false
  if (dashboardData.dashboard?.role === 'student') {
    try {
      const response = await fetcher('/api/student/exams', { cache: 'no-store' })
      if (!response.ok) throw new Error('Không tải được lịch kiểm tra.')
      const data = await response.json() as { exams?: Array<{
        id: string
        title: string
        instructions: string | null
        status: string
        openAt: number
        activeSession: unknown | null
        submission: unknown | null
      }> }
      const pending = (data.exams ?? []).filter((exam) => !exam.submission && (exam.status === 'open' || exam.status === 'scheduled' || exam.activeSession))
      pending.sort((left, right) => {
        const leftOpen = left.status === 'open' || left.activeSession ? 0 : 1
        const rightOpen = right.status === 'open' || right.activeSession ? 0 : 1
        return leftOpen - rightOpen || left.openAt - right.openAt
      })
      const exam = pending[0]
      if (exam) nextExam = { id: exam.id, title: exam.title, instructions: exam.instructions, status: exam.activeSession || exam.status === 'open' ? 'open' : 'scheduled', openAt: exam.openAt }
    } catch {
      examsLoadFailed = true
    }
  }

  return {
    dashboard: dashboardData.dashboard as LearningDashboardData,
    lessons: orderLearningPathLessons(curriculumData.lessons ?? []),
    nextExam,
    examsLoadFailed,
  }
}
