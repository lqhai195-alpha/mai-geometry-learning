import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { GET as getCatalog } from './route'
import { GET as getShape } from './[shapeKey]/route'

const originalAppMode = process.env.NEXT_PUBLIC_APP_MODE

describe('student shape catalog', () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_APP_MODE = 'preview'
  })

  afterEach(() => {
    if (originalAppMode === undefined) delete process.env.NEXT_PUBLIC_APP_MODE
    else process.env.NEXT_PUBLIC_APP_MODE = originalAppMode
  })

  it('returns only grade 7-9 curriculum content', async () => {
    const response = await getCatalog()
    const payload = await response.json() as {
      shapes: Array<{ shapeKey: string }>
      examples: Array<{ grade: string; shapeKey: string }>
    }

    expect(payload.shapes).toHaveLength(9)
    expect(payload.shapes.map((shape) => shape.shapeKey)).toContain('quadrilateral_prism')
    expect(payload.examples.every((example) => example.grade !== 'lop6')).toBe(true)
    expect(payload.examples.some((example) => example.shapeKey === 'point')).toBe(false)
  })

  it('blocks a legacy shape outside the grade 7-9 curriculum', async () => {
    const response = await getShape(new Request('http://localhost/api/geo-ai/shapes/point'), {
      params: Promise.resolve({ shapeKey: 'point' }),
    })

    expect(response.status).toBe(404)
  })
})
