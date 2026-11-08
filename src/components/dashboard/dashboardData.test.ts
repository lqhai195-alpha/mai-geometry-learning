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

  it('uses an open classroom exam before scheduled exams, not lesson assignments', async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === '/api/dashboard') return new Response(JSON.stringify({ dashboard: { role: 'student', assignments: [{ id: 'lesson-assignment', title: 'Bài học được giao' }] } }))
      if (String(input) === '/api/curriculum/lessons') return new Response(JSON.stringify({ lessons }))
      return new Response(JSON.stringify({ exams: [
        { id: 'scheduled-exam', title: 'Thi ngày mai', instructions: null, status: 'scheduled', openAt: 200, activeSession: null, submission: null },
        { id: 'open-exam', title: 'Thi đang mở', instructions: null, status: 'open', openAt: 100, activeSession: null, submission: null },
        { id: 'done-exam', title: 'Thi đã nộp', instructions: null, status: 'open', openAt: 50, activeSession: null, submission: { id: 'submission' } },
      ] }))
    })
    const result = await loadDashboardData(fetcher)
    expect(fetcher).toHaveBeenCalledWith('/api/student/exams', { cache: 'no-store' })
    expect(result.nextExam).toMatchObject({ id: 'open-exam', title: 'Thi đang mở' })
    expect(result.examsLoadFailed).toBe(false)
  })

  it('keeps the learning dashboard available when the exam list fails', async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === '/api/dashboard') return new Response(JSON.stringify({ dashboard: { role: 'student', assignments: [] } }))
      if (String(input) === '/api/curriculum/lessons') return new Response(JSON.stringify({ lessons }))
      return new Response(JSON.stringify({ error: 'Lịch thi chưa sẵn sàng.' }), { status: 503 })
    })
    await expect(loadDashboardData(fetcher)).resolves.toMatchObject({ nextExam: null, examsLoadFailed: true })
  })

  it('treats an unfinished exam session as ready to resume', async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === '/api/dashboard') return new Response(JSON.stringify({ dashboard: { role: 'student', assignments: [] } }))
      if (String(input) === '/api/curriculum/lessons') return new Response(JSON.stringify({ lessons }))
      return new Response(JSON.stringify({ exams: [
        { id: 'resume-exam', title: 'Bài đang làm', instructions: null, status: 'scheduled', openAt: 100, activeSession: { id: 'session' }, submission: null },
      ] }))
    })
    await expect(loadDashboardData(fetcher)).resolves.toMatchObject({ nextExam: { id: 'resume-exam', status: 'open' } })
  })
})
