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
      taxonomy: Array<{ count: number }>
    }
    expect(payload.pagination.total).toBe(469)
    expect(payload.teacherDocx).toHaveLength(60)
    expect(payload.teacherDocx.filter((question) => question.status === 'published')).toHaveLength(60)
    expect(payload.exerciseBank).toHaveLength(0)
    expect(payload.taxonomy.reduce((total, group) => total + group.count, 0)).toBe(469)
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
    expect(approved.pagination.total).toBe(55)
    expect(approved.teacherDocx.every((question) => question.status === 'published')).toBe(true)
    expect(approved.reviewSummary).toEqual({ total: 469, published: 469, needsReview: 0 })

    const pendingResponse = await GET(new Request('http://test/api/exercises/all?filter=docx&reviewStatus=needs_review'))
    const pending = await pendingResponse.json() as { teacherDocx: Array<{ id: string; status: string; manualReviewNote: string }>; pagination: { total: number } }
    expect(pending.pagination.total).toBe(0)
    expect(pending.teacherDocx.every((question) => question.status === 'needs_review')).toBe(true)
    expect(pending.teacherDocx).toEqual([])
  })

  it('shows the owner-corrected cube answer and the original three-choice pyramid question', async () => {
    auth.role = 'teacher'
    const response = await GET(new Request('http://test/api/exercises/all?filter=docx&reviewStatus=published&pageSize=100'))
    const payload = await response.json() as { teacherDocx: Array<{ id: string; options: string[]; answer: string; status: string }> }
    const cube = payload.teacherDocx.find((question) => question.id === 'teacher-20261028-cube-005')
    expect(cube?.status).toBe('published')
    expect(cube?.options[0]).toContain('8 đường chéo')
    expect(cube?.answer).toContain('8 đường chéo')
    const pyramidResponse = await GET(new Request('http://test/api/exercises/all?filter=docx&shape=square_pyramid&reviewStatus=published&pageSize=100'))
    const pyramid = await pyramidResponse.json() as typeof payload
    const original = pyramid.teacherDocx.find((question) => question.id === 'teacher-20261028-square_pyramid-014')
    expect(original?.options).toEqual(['Hình A', 'Hình B', 'Hình C'])
    expect(original?.answer).toBe('Hình C')
  })

  it('keeps the red source classification and flags the inconsistent pyramid question', async () => {
    auth.role = 'teacher'
    const response = await GET(new Request('http://test/api/exercises/all?filter=docx&shape=square_pyramid&sourceLevel=th%C3%B4ng%20hi%E1%BB%83u&sourceCategory=surface_area&q=ch%C3%B3p%20t%E1%BB%A9%20gi%C3%A1c%20%C4%91%E1%BB%81u'))
    const payload = await response.json() as { teacherDocx: Array<{ id: string; sourceCategory: string; sourceFile: string; prompt: string; manualReviewNote: string; assetSpec: { src: string } | null }>; taxonomy: Array<{ shapeKey: string; level: string; category: string; count: number }> }
    const revised = payload.teacherDocx.find((question) => question.id === 'teacher-20261028-square_pyramid-013')
    expect(revised?.sourceCategory).toBe('surface_area')
    expect(revised?.sourceFile).toContain('35 câu đã kiểm tra lại.docx')
    expect(revised?.assetSpec?.src).toContain('pyramid-four-choices-reviewed.png')
    expect(revised?.manualReviewNote).toContain('Dòng phân loại gốc')
    expect(payload.taxonomy.find((item) => item.shapeKey === 'square_pyramid'
      && item.level === 'thông hiểu' && item.category === 'surface_area')?.count).toBe(11)
  })

  it('filters by the exact Word form, including the combined sphere volume forms', async () => {
    auth.role = 'teacher'
    const params = new URLSearchParams({
      filter: 'docx', shape: 'sphere', sourceLevel: 'vận dụng',
      sourceForm: 'Tổng hợp thể tích hình trụ và hình cầu',
    })
    const response = await GET(new Request(`http://test/api/exercises/all?${params}`))
    const payload = await response.json() as {
      teacherDocx: Array<{ id: string }>
      pagination: { total: number }
      taxonomy: Array<{ shapeKey: string; level: string; form: string; count: number }>
    }
    expect(payload.pagination.total).toBe(1)
    expect(payload.teacherDocx.map((question) => question.id)).toEqual(['teacher-20261028-sphere-053'])
    expect(payload.taxonomy.some((item) => item.shapeKey === 'sphere' && item.level === 'vận dụng'
      && item.form === 'Tổng hợp thể tích hình trụ và hình cầu' && item.count === 1)).toBe(true)
  })

  it('does not expose the review queue to students', async () => {
    auth.role = 'student'
    const response = await GET(new Request('http://test/api/exercises/all?filter=docx'))
    expect(response.status).toBe(403)
  })
})
