import { existsSync } from 'node:fs'
import { join } from 'node:path'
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
        expect(activity.steps.length).toBeGreaterThanOrEqual(activity.lessonKey === 'rectangular_prism' && activity.kind === 'basic_build' ? 5 : activity.kind === 'basic_build' ? 7 : 6)
        expect(activity.materials.length).toBeGreaterThanOrEqual(4)
        expect(activity.safetyNotes.length).toBeGreaterThanOrEqual(2)
        expect(activity.checklist.length).toBeGreaterThanOrEqual(4)

        const stepIds = new Set<string>()
        for (const step of activity.steps) {
          expect(stepIds.has(step.id)).toBe(false)
          stepIds.add(step.id)
          expect(step.title.trim().length).toBeGreaterThan(0)
          expect(step.instruction.trim().length).toBeGreaterThan(30)
          expect(step.diagram).toMatch(/\.(svg|webp)$/)
          expect(existsSync(join(process.cwd(), 'public', step.diagram!.replace(/^\//, '')))).toBe(true)
        }
      }
    }
    const rectangularBasic = getPracticalActivitiesForLesson('rectangular_prism').find((activity) => activity.kind === 'basic_build')!
    expect(rectangularBasic.steps.some((step) => step.id === 'add-glue-tabs')).toBe(false)
    expect(rectangularBasic.steps.every((step) => !`${step.instruction} ${step.tip ?? ''}`.toLowerCase().includes('tai dán'))).toBe(true)
    expect(rectangularBasic.steps.map((step) => step.diagram)).not.toEqual(expect.arrayContaining([
      '/practical/rectangular-prism/ai-guides/basic-04-add-glue-tabs.webp',
      '/practical/rectangular-prism/ai-guides/basic-05-cut-outline.webp',
      '/practical/rectangular-prism/ai-guides/basic-06-score-and-fold.webp',
      '/practical/rectangular-prism/ai-guides/basic-07-glue-assemble.webp',
    ]))

    const rectangularCreative = getPracticalActivitiesForLesson('rectangular_prism').find((activity) => activity.kind === 'creative_build')!
    expect(rectangularCreative.steps.every((step) => step.diagram?.includes('/ai-guides/'))).toBe(true)
    expect(rectangularCreative.steps.find((step) => step.id === 'build-base-and-lid')?.diagram)
      .toContain('no-tabs-v2')
    expect(versionIds.size).toBe(18)
  })

  it('keeps the two curved-paper builds physically constructible', () => {
    const cylinderCreative = getPracticalActivitiesForLesson('cylinder')
      .find((activity) => activity.kind === 'creative_build')!
    expect(cylinderCreative.steps.find((step) => step.id === 'draw-body-base')?.instruction)
      .toContain('dải tai')
    expect(cylinderCreative.steps.find((step) => step.id === 'reinforce-base')?.diagram)
      .toBe('/practical/cylinder/pencil-holder-guide.svg')

    const sphereBasic = getPracticalActivitiesForLesson('sphere')
      .find((activity) => activity.kind === 'basic_build')!
    expect(sphereBasic.steps.find((step) => step.id === 'close-sphere')?.instruction)
      .toContain('không phải đường cắt ngang xích đạo')
    expect(sphereBasic.steps.find((step) => step.id === 'close-sphere')?.diagram)
      .toBe('/practical/sphere/globe-assembly.svg')
  })
})
