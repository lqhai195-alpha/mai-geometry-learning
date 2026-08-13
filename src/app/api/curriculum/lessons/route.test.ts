import { describe, expect, it } from 'vitest'
import { GET as listLessons } from './route'
import { GET as getLesson } from './[lessonKey]/route'

describe('curriculum lesson routes', () => {
  it('returns only the selected core lesson summaries', async () => {
    const response = await listLessons()
    const payload = await response.json() as { lessons: Array<{ key: string }> }

    expect(response.status).toBe(200)
    expect(payload.lessons).toHaveLength(9)
    expect(payload.lessons.map((lesson) => lesson.key)).toContain('quadrilateral_prism')
    expect(payload.lessons.map((lesson) => lesson.key)).not.toContain('hyperboloid')
  })

  it('returns 404 when a legacy-only shape is requested', async () => {
    const response = await getLesson(new Request('http://localhost/api/curriculum/lessons/hyperboloid'), {
      params: Promise.resolve({ lessonKey: 'hyperboloid' }),
    })

    expect(response.status).toBe(404)
    await expect(response.json()).resolves.toEqual({ error: 'Không tìm thấy bài học.' })
  })
})
