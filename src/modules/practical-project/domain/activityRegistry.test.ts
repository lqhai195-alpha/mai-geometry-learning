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
        expect(activity.steps.length).toBeGreaterThanOrEqual(
          activity.lessonKey === 'rectangular_prism' && activity.kind === 'basic_build'
            ? 5
            : activity.lessonKey === 'rectangular_prism' && activity.kind === 'creative_build'
              ? 4
              : activity.lessonKey === 'cube' && activity.kind === 'creative_build'
                ? 4
              : activity.lessonKey === 'triangular_prism' && activity.kind === 'creative_build'
                ? 4
              : activity.lessonKey === 'quadrilateral_prism' && activity.kind === 'creative_build'
                ? 3
              : activity.lessonKey === 'triangular_pyramid' && activity.kind === 'creative_build'
                ? 5
              : activity.lessonKey === 'cylinder' && activity.kind === 'creative_build'
                ? 4
              : activity.lessonKey === 'sphere' && activity.kind === 'creative_build'
                ? 4
              : activity.kind === 'basic_build' ? 7 : 6,
        )
        expect(activity.materials.length).toBeGreaterThanOrEqual(
          activity.kind === 'creative_build' && ['rectangular_prism', 'cube', 'triangular_prism', 'triangular_pyramid', 'square_pyramid', 'cylinder', 'cone', 'sphere'].includes(activity.lessonKey) ? 3 : 4,
        )
        expect(activity.safetyNotes.length).toBeGreaterThanOrEqual(2)
        expect(activity.checklist.length).toBeGreaterThanOrEqual(4)

        const stepIds = new Set<string>()
        for (const step of activity.steps) {
          expect(stepIds.has(step.id)).toBe(false)
          stepIds.add(step.id)
          expect(step.title.trim().length).toBeGreaterThan(0)
          expect(step.instruction.trim().length).toBeGreaterThan(['rectangular_prism', 'cube'].includes(activity.lessonKey) && activity.kind === 'creative_build' ? 10 : 30)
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
    expect(rectangularCreative.steps).toHaveLength(4)
    expect(rectangularCreative.steps.map((step) => step.id)).toEqual([
      'draw-cut-net',
      'fold-dashed-lines',
      'glue-edges',
      'finish-with-bow',
    ])
    const cubeCreative = getPracticalActivitiesForLesson('cube').find((activity) => activity.kind === 'creative_build')!
    expect(cubeCreative.title).toBe('Chiếc hộp đựng quà')
    expect(cubeCreative.steps.map((step) => step.id)).toEqual([
      'draw-cut-net',
      'fold-dashed-lines',
      'glue-edges',
      'finish-gift-box',
    ])
    expect(cubeCreative.steps.map((step) => step.diagram)).toEqual(
      [1, 2, 3, 4].map((step) => `/practical/cube/textbook/gift-box-step-${step}.webp`),
    )
    const triangularCreative = getPracticalActivitiesForLesson('triangular_prism').find((activity) => activity.kind === 'creative_build')!
    expect(triangularCreative.steps.map((step) => step.id)).toEqual([
      'draw-cut-net',
      'fold-dashed-lines',
      'glue-base-flaps',
      'finish-calendar',
    ])
    const quadrilateralCreative = getPracticalActivitiesForLesson('quadrilateral_prism').find((activity) => activity.kind === 'creative_build')!
    expect(quadrilateralCreative.steps.map((step) => step.id)).toEqual([
      'draw-cut-net',
      'fold-score',
      'assemble-decorate',
    ])
    const triangularPyramidCreative = getPracticalActivitiesForLesson('triangular_pyramid').find((activity) => activity.kind === 'creative_build')!
    expect(triangularPyramidCreative.steps.map((step) => step.id)).toEqual([
      'draw-cut-nets',
      'glue-faces',
      'complete-pyramids',
      'stack-pyramids',
      'decorate-tree',
    ])
    const squarePyramidCreative = getPracticalActivitiesForLesson('square_pyramid').find((activity) => activity.kind === 'creative_build')!
    expect(squarePyramidCreative.title).toBe('Thực hành làm mô hình lều trại trẻ em')
    expect(squarePyramidCreative.steps.map((step) => step.id)).toEqual([
      'prepare-tent-materials',
      'draw-cut-tent-net',
      'fold-tent-creases',
      'glue-tent-faces',
      'tie-tent-poles',
      'decorate-tent',
    ])
    expect(squarePyramidCreative.steps.map((step) => step.diagram)).toEqual(
      [1, 2, 3, 4, 5, 6].map((step) => `/practical/square-pyramid/textbook/tent-step-${step}.webp`),
    )
    const cylinderCreative = getPracticalActivitiesForLesson('cylinder').find((activity) => activity.kind === 'creative_build')!
    expect(cylinderCreative.steps.map((step) => step.id)).toEqual([
      'draw-cut-pieces',
      'roll-body',
      'glue-bottom',
      'finish-holder',
    ])
    expect(cylinderCreative.steps.map((step) => step.diagram)).toEqual(
      [1, 2, 3, 4].map((step) => `/practical/cylinder/textbook/pencil-holder-step-${step}.webp`),
    )
    const coneCreative = getPracticalActivitiesForLesson('cone').find((activity) => activity.kind === 'creative_build')!
    expect(coneCreative.steps.map((step) => step.id)).toEqual([
      'draw-cut-semicircle',
      'cut-shark-figures',
      'decorate-semicircle',
      'roll-glue-hat',
      'attach-fin',
      'finish-hat',
    ])
    expect(coneCreative.steps.map((step) => step.diagram)).toEqual(
      [1, 2, 3, 4, 5, 6].map((step) => `/practical/cone/textbook/baby-shark-hat-step-${step}.webp`),
    )
    const sphereCreative = getPracticalActivitiesForLesson('sphere').find((activity) => activity.kind === 'creative_build')!
    expect(sphereCreative.steps.map((step) => step.id)).toEqual([
      'cut-slotted-discs',
      'assemble-sphere-frame',
      'cover-with-paper-clay',
      'paint-finish-globe',
    ])
    expect(sphereCreative.steps.map((step) => step.diagram)).toEqual(
      [1, 2, 3, 4].map((step) => `/practical/sphere/textbook/paper-clay-globe-step-${step}.webp`),
    )
    expect(versionIds.size).toBe(18)
  })

  it('keeps the two curved-paper builds physically constructible', () => {
    const cylinderCreative = getPracticalActivitiesForLesson('cylinder')
      .find((activity) => activity.kind === 'creative_build')!
    expect(cylinderCreative.steps.find((step) => step.id === 'draw-cut-pieces')?.instruction)
      .toContain('mép dán dọc')
    expect(cylinderCreative.steps.find((step) => step.id === 'glue-bottom')?.instruction)
      .toContain('nắp dưới')

    const sphereBasic = getPracticalActivitiesForLesson('sphere')
      .find((activity) => activity.kind === 'basic_build')!
    expect(sphereBasic.steps.find((step) => step.id === 'close-sphere')?.instruction)
      .toContain('không phải đường cắt ngang xích đạo')
    expect(sphereBasic.steps.find((step) => step.id === 'close-sphere')?.diagram)
      .toBe('/practical/sphere/globe-assembly.svg')
  })
})
