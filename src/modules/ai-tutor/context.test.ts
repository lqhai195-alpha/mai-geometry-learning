import { describe, expect, it } from 'vitest'
import { legacyCurriculumAdapter } from '@/modules/curriculum/infrastructure/legacyCurriculumAdapter'
import { tutorLessonContext } from './context'

describe('tutor lesson context', () => {
  it('uses the current section and reviewed lesson data without example solutions', () => {
    const lesson = legacyCurriculumAdapter.getCoreLesson('cube')!
    const context = tutorLessonContext(lesson, 'formula-memory')
    expect(context.sectionId).toBe('formula-memory')
    expect(context.text).toContain(lesson.title)
    expect(context.text).toContain(lesson.formulas[0]!.plainText)
    expect(context.text).toContain('GHI NHỚ KIẾN THỨC')
    expect(context.text).not.toContain('solutionSteps')
  })

  it('falls back to exploration for an invalid section', () => {
    const lesson = legacyCurriculumAdapter.getCoreLesson('sphere')!
    expect(tutorLessonContext(lesson, 'unknown').sectionId).toBe('explore')
  })
})
