import type { CoreLessonKey, LessonBand } from '@/modules/curriculum/domain/lesson'

export type PracticeCatalog = {
  grades: Array<{ band: LessonBand; label: string; title: string; description: string }>
  lessons: Array<{
    key: CoreLessonKey
    title: string
    shortTitle: string
    band: LessonBand
    description: string
    practice: {
      attemptCount: number
      latestScore: number | null
      latestTotal: number | null
      latestAt: number | null
      bestScore10: number | null
    }
  }>
  activeSession: { id: string; shapeKey: CoreLessonKey; assessmentUnitKey: string | null; answeredCount: number; questionCount: number; updatedAt: number } | null
  recentAttempts: Array<{ id: string; shapeKey: CoreLessonKey; score: number; total: number; createdAt: number }>
}

type PracticeFetcher = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>

async function readError(response: Response, fallback: string): Promise<Error | null> {
  if (response.ok) return null
  const data = await response.json().catch(() => ({})) as { error?: unknown }
  return new Error(typeof data.error === 'string' ? data.error : fallback)
}

export async function loadPracticeCatalog(fetcher: PracticeFetcher = fetch): Promise<PracticeCatalog> {
  const response = await fetcher('/api/student/practice', { cache: 'no-store' })
  const error = await readError(response, 'Chưa tải được không gian luyện tập.')
  if (error) throw error
  return response.json() as Promise<PracticeCatalog>
}

export async function abandonPracticeSession(
  sessionId: string,
  fetcher: PracticeFetcher = fetch,
): Promise<void> {
  const response = await fetcher(`/api/student/assessment-sessions/${sessionId}/abandon`, { method: 'POST' })
  const error = await readError(response, 'Chưa thể tạo lượt mới.')
  if (error) throw error
}
