import { describe, expect, it } from 'vitest'
import { getPreviewDashboard } from './previewDashboard'

describe('getPreviewDashboard', () => {
  it('presents the public preview as a Grade 7-9 student journey', () => {
    const dashboard = getPreviewDashboard()

    expect(dashboard.role).toBe('preview')
    expect(dashboard.stats).toContainEqual(expect.objectContaining({ label: 'Bài học 3D', value: '9' }))
    expect(dashboard.stats.map((stat) => `${stat.label} ${stat.note}`).join(' ')).not.toMatch(/lớp 6/i)
    expect(dashboard.classrooms).toHaveLength(1)
    expect(dashboard.assignments.map((assignment) => assignment.shapeKey)).toEqual([
      'triangular_prism',
      'square_pyramid',
      'cylinder',
    ])
    expect(dashboard.submissions.every((submission) => !submission.studentName)).toBe(true)
    expect(dashboard.resume?.href).toContain('/learn/triangular_prism?step=')
  })
})
