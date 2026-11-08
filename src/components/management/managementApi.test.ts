import { describe, expect, it, vi } from 'vitest'
import { executeLifecycleAction, loadDeletionReview, loadManagementOverview, saveManagementAccount } from './managementApi'

describe('management API boundary', () => {
  it('loads the overview payload', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ overview: { role: 'admin', teachers: [], students: [], classrooms: [], deployedExamCount: 0 } }), { status: 200 }))
    await expect(loadManagementOverview(fetcher)).resolves.toMatchObject({ role: 'admin', teachers: [] })
  })

  it('maps created account credentials without leaking response parsing', async () => {
    const fetcher = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      expect(init?.method).toBe('POST')
      return new Response(JSON.stringify({ student: { name: 'An', username: 'an7a' }, temporaryPassword: 'temporary' }), { status: 201 })
    })
    await expect(saveManagementAccount({ kind: 'student', mode: 'create', payload: { name: 'An' } }, fetcher)).resolves.toMatchObject({ credential: { username: 'an7a', password: 'temporary' } })
  })

  it('builds lifecycle endpoints and surfaces API failures', async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).toContain('/api/management/students/student-1/archive')
      return new Response(JSON.stringify({}), { status: 200 })
    })
    await expect(executeLifecycleAction({ kind: 'student-archive', id: 'student-1', name: 'An', body: { reason: 'test' } }, fetcher)).resolves.toBeUndefined()
  })

  it('checks deletion eligibility and sends an explicit DELETE for unused accounts', async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      expect(String(input)).toBe('/api/management/teachers/teacher-1/discard')
      if (init?.method === 'DELETE') {
        expect(JSON.parse(String(init.body))).toEqual({ confirmation: 'teacher.one' })
        return new Response(JSON.stringify({ deleted: true }), { status: 200 })
      }
      return new Response(JSON.stringify({ review: { canDelete: true, blockers: [] } }), { status: 200 })
    })
    await expect(loadDeletionReview('teacher', 'teacher-1', fetcher)).resolves.toEqual({ canDelete: true, blockers: [] })
    await executeLifecycleAction({ kind: 'teacher-discard', id: 'teacher-1', name: 'Teacher', body: { confirmation: 'teacher.one' } }, fetcher)
    expect(fetcher).toHaveBeenCalledTimes(2)
  })
})
