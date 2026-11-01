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
    expect(payload.teacherDocx.filter((question) => question.status === 'published')).toHaveLength(49)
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
      .toEqual(['teacher-20261028-sphere-001', 'teacher-20261028-sphere-002',
        'teacher-20261028-sphere-003', 'teacher-20261028-sphere-004',
        'teacher-20261028-sphere-005', 'teacher-20261028-sphere-006',
        'teacher-20261028-sphere-007',
        'teacher-20261028-sphere-008', 'teacher-20261028-sphere-009',
        'teacher-20261028-sphere-010', 'teacher-20261028-sphere-011', 'teacher-20261028-sphere-012',
        'teacher-20261028-sphere-013', 'teacher-20261028-sphere-014', 'teacher-20261028-sphere-015'])
    expect(payload.teacherDocx[0]?.assetSpec?.src).toContain('sphere-001-3513497f.png')
  })

  it('separates approved questions from the review queue after taxonomy filters', async () => {
    auth.role = 'teacher'
    const approvedResponse = await GET(new Request('http://test/api/exercises/all?filter=docx&shape=sphere&reviewStatus=published'))
    const approved = await approvedResponse.json() as { teacherDocx: Array<{ status: string }>; pagination: { total: number }; reviewSummary: { total: number; published: number; needsReview: number } }
    expect(approved.pagination.total).toBe(54)
    expect(approved.teacherDocx.every((question) => question.status === 'published')).toBe(true)
    expect(approved.reviewSummary).toEqual({ total: 469, published: 434, needsReview: 35 })

    const pendingResponse = await GET(new Request('http://test/api/exercises/all?filter=docx&shape=sphere&reviewStatus=needs_review'))
    const pending = await pendingResponse.json() as { teacherDocx: Array<{ status: string }>; pagination: { total: number } }
    expect(pending.pagination.total).toBe(1)
    expect(pending.teacherDocx.every((question) => question.status === 'needs_review')).toBe(true)
  })

  it('does not expose the review queue to students', async () => {
    auth.role = 'student'
    const response = await GET(new Request('http://test/api/exercises/all?filter=docx'))
    expect(response.status).toBe(403)
  })
})
