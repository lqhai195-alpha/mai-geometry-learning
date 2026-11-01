import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'

const auth = vi.hoisted(() => ({ role: 'teacher' }))
vi.mock('@/lib/learningAuth', () => ({
  requireLearningRole: async () => ({ ok: true, session: { role: auth.role } }),
}))

import { GET } from './route'

const sourceDir = process.env.TEACHER_DOCX_SOURCE_DIR || join(homedir(), 'Downloads')

describe('teacher DOCX source media', () => {
  it('blocks students before reading a source file', async () => {
    auth.role = 'student'
    const response = await GET(new Request('http://test'), { params: Promise.resolve({ questionId: 'teacher-20261028-sphere-001', mediaIndex: '0' }) })
    expect(response.status).toBe(403)
  })

  it.skipIf(!existsSync(join(sourceDir, 'BAI_TAP_HINH_CAU.docx')))('returns the matching PNG to a teacher', async () => {
    auth.role = 'teacher'
    const response = await GET(new Request('http://test'), { params: Promise.resolve({ questionId: 'teacher-20261028-sphere-001', mediaIndex: '0' }) })
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/png')
    const bytes = new Uint8Array(await response.arrayBuffer())
    expect(Array.from(bytes.slice(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10])
  })

  it.skipIf(!existsSync(join(sourceDir, '35 câu đã kiểm tra lại.docx')))('reads the revised Word image for a corrected question', async () => {
    auth.role = 'teacher'
    const response = await GET(new Request('http://test'), { params: Promise.resolve({ questionId: 'teacher-20261028-cube-013', mediaIndex: '0' }) })
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/png')
    expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(100)
  })
})
