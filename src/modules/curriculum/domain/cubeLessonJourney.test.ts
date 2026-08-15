import { describe, expect, it } from 'vitest'
import { legacyCurriculumAdapter } from '../infrastructure/legacyCurriculumAdapter'
import {
  canOpenCubeSection,
  CUBE_LESSON_SECTIONS,
  cubeSectionForStepId,
  cubeSectionStepIds,
  isCubeSectionComplete,
  isCubeSectionRepeatable,
} from './cubeLessonJourney'

describe('cube lesson journey', () => {
  const lesson = legacyCurriculumAdapter.getCoreLesson('cube')!

  it('presents six sections while retaining the eight stable progress steps', () => {
    expect(CUBE_LESSON_SECTIONS).toHaveLength(6)
    expect(lesson.steps).toHaveLength(8)
    expect(cubeSectionStepIds(CUBE_LESSON_SECTIONS[0]!, lesson.steps)).toEqual([
      'cube:observe',
      'cube:identify',
      'cube:manipulate',
    ])
    expect(cubeSectionForStepId('cube:verify').id).toBe('formula-discovery')
  })

  it('unlocks one visible section at a time and keeps the workshop optional', () => {
    const explore = CUBE_LESSON_SECTIONS[0]!
    const discovery = CUBE_LESSON_SECTIONS[1]!
    const workshop = CUBE_LESSON_SECTIONS.at(-1)!
    expect(canOpenCubeSection(discovery, lesson.steps, [])).toBe(false)
    expect(canOpenCubeSection(discovery, lesson.steps, cubeSectionStepIds(explore, lesson.steps))).toBe(true)
    expect(isCubeSectionComplete(workshop, lesson.steps, lesson.steps.map((step) => step.id))).toBe(false)
    expect(canOpenCubeSection(workshop, lesson.steps, lesson.steps.map((step) => step.id))).toBe(true)
  })

  it('keeps completed practice repeatable without making other sections repeat actions', () => {
    const examples = CUBE_LESSON_SECTIONS.find((section) => section.id === 'examples')!
    const practice = CUBE_LESSON_SECTIONS.find((section) => section.id === 'practice')!
    expect(isCubeSectionRepeatable(examples)).toBe(false)
    expect(isCubeSectionRepeatable(practice)).toBe(true)
  })
})
