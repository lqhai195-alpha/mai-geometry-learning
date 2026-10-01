import { describe, expect, it, vi } from 'vitest'
import type { CoreLessonSummary } from '@/modules/curriculum/domain/lesson'
import { loadDashboardData } from './dashboardData'

const lessons: CoreLessonSummary[] = [
  {
    key: 'cube',
    revision: 4,
    title: 'Hình lập phương',
    shortTitle: 'Lập phương',
    kind: 'polyhedron',
    band: 'grade-7',
    description: 'Bài học',
    primaryFormula: 'V = a³',
    exampleCount: 2,
    hasExperiment: true,
    stepCount: 8,
  },
]

describe('loadDashboardData', () => {
  it('loads dashboard and curriculum in parallel and orders the lesson catalog', async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === '/api/dashboard') {
        return new Response(JSON.stringify({ dashboard: { role: 'preview', assignments: [], classrooms: [], submissions: [], stats: [], resume: null, name: 'Mai' } }), { status: 200 })
      }
      return new Response(JSON.stringify({ lessons }), { status: 200 })
    })

    const result = await loadDashboardData(fetcher)

    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(result.dashboard.role).toBe('preview')
    expect(result.lessons.map((lesson) => lesson.key)).toEqual(['cube'])
  })

  it('surfaces API errors with the server message', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ error: 'Không tải được.' }), { status: 503 }))

    await expect(loadDashboardData(fetcher)).rejects.toThrow('Không tải được.')
  })
})
