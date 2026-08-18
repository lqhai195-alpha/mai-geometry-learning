import { describe, expect, it } from 'vitest'
import { getPracticalActivitiesForLesson } from './activityRegistry'

const LESSON_KEYS = [
  'rectangular_prism',
  'cube',
  'triangular_prism',
  'quadrilateral_prism',
  'triangular_pyramid',
  'square_pyramid',
  'cylinder',
  'cone',
  'sphere',
] as const

describe('practical activity registry', () => {
  it('provides a basic and creative activity for every lesson', () => {
    const versionIds = new Set<string>()
    for (const lessonKey of LESSON_KEYS) {
      const activities = getPracticalActivitiesForLesson(lessonKey)
      expect(activities).toHaveLength(2)
      expect(activities.map((activity) => activity.activityKey)).toEqual(['basic_build', 'creative_build'])
      for (const activity of activities) {
        expect(versionIds.has(activity.versionId)).toBe(false)
        versionIds.add(activity.versionId)
        expect(activity.steps.length).toBeGreaterThanOrEqual(activity.kind === 'basic_build' ? 7 : 6)
        expect(activity.steps.every((step) => step.diagram?.endsWith('.webp'))).toBe(true)
      }
    }
    expect(versionIds.size).toBe(18)
  })
})
