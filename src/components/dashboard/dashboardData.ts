import type { CoreLessonSummary } from '@/modules/curriculum/domain/lesson'
import type { LearningDashboardData } from '@/modules/classroom/domain/models'
import { orderLearningPathLessons } from '@/modules/curriculum/domain/learningPath'

export interface DashboardData {
  dashboard: LearningDashboardData
  lessons: CoreLessonSummary[]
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

  return {
    dashboard: dashboardData.dashboard as LearningDashboardData,
    lessons: orderLearningPathLessons(curriculumData.lessons ?? []),
  }
}
