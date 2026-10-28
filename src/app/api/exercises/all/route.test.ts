import { describe, expect, it, vi } from 'vitest'

const auth = vi.hoisted(() => ({ role: 'teacher' }))

vi.mock('@/lib/learningAuth', () => ({
  requireLearningRole: async () => auth.role === 'student'
    ? { ok: true, session: { role: 'student' } }
    : { ok: true, session: { role: 'teacher' } },
}))

import { GET } from './route'

describe('teacher DOCX intake', () => {
  it('shows all 469 source questions with only reviewed questions published', async () => {
    auth.role = 'teacher'
    const response = await GET(new Request('http://test/api/exercises/all?filter=docx'))
    const payload = await response.json() as {
      teacherDocx: Array<{ id: string; status: string }>
      exerciseBank: unknown[]
      pagination: { total: number }
    }
    expect(payload.pagination.total).toBe(469)
    expect(payload.teacherDocx).toHaveLength(60)
    expect(payload.teacherDocx.filter((question) => question.status === 'published')).toHaveLength(12)
    expect(payload.exerciseBank).toHaveLength(0)
  })

  it('paginates and filters the unpublished source questions by the teacher taxonomy', async () => {
    auth.role = 'teacher'
    const response = await GET(new Request('http://test/api/exercises/all?filter=docx&shape=sphere&sourceLevel=nh%E1%BA%ADn%20bi%E1%BA%BFt&sourceCategory=elements&pageSize=20'))
    expect(response.status).toBe(200)
    const payload = await response.json() as {
      teacherDocx: Array<{ id: string; shapeKey: string; sourceLevel: string; sourceCategory: string; status: string; sourceMediaCount: number; assetSpec?: { src?: string } }>
      pagination: { total: number }
    }
    expect(payload.pagination.total).toBe(15)
    expect(payload.teacherDocx).toHaveLength(15)
    expect(payload.teacherDocx.every((question) => question.shapeKey === 'sphere'
      && question.sourceLevel === 'nhận biết'
      && question.sourceCategory === 'elements'
      && question.sourceMediaCount > 0)).toBe(true)
    expect(payload.teacherDocx.filter((question) => question.status === 'published').map((question) => question.id))
      .toEqual(['teacher-20261028-sphere-001'])
    expect(payload.teacherDocx[0]?.assetSpec?.src).toContain('sphere-001-3513497f.png')
  })

  it('does not expose the review queue to students', async () => {
    auth.role = 'student'
    const response = await GET(new Request('http://test/api/exercises/all?filter=docx'))
    expect(response.status).toBe(403)
  })
})
