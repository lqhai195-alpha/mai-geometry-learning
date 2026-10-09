import { describe, expect, it } from 'vitest'
import { legacyCurriculumAdapter } from '../infrastructure/legacyCurriculumAdapter'
import {
  canOpenCubeSection,
  CUBE_LESSON_SECTIONS,
  cubeSectionForStepId,
  cubeSectionStepIds,
  isCubeSectionComplete,
  isCubeSectionRepeatable,
  getLessonSections,
  canonicalLessonSectionId,
} from './cubeLessonJourney'

describe('cube lesson journey', () => {
  const lesson = legacyCurriculumAdapter.getCoreLesson('cube')!

  it('presents eight sections while retaining the eight stable progress steps', () => {
    expect(CUBE_LESSON_SECTIONS).toHaveLength(8)
    expect(lesson.steps).toHaveLength(8)
    expect(cubeSectionStepIds(CUBE_LESSON_SECTIONS[0]!, lesson.steps)).toEqual([
      'cube:observe',
      'cube:identify',
      'cube:manipulate',
    ])
    expect(cubeSectionForStepId('cube:verify').id).toBe('formula-discovery')
  })

  it('uses the source-aligned labels in the default journey', () => {
    expect(CUBE_LESSON_SECTIONS.map((section) => section.label)).toEqual([
      'KHÁM PHÁ CÁC YẾU TỐ CƠ BẢN',
      'HÌNH THÀNH CÔNG THỨC',
      'GHI NHỚ KIẾN THỨC',
      'VÍ DỤ MINH HỌA',
      'LUYỆN TẬP',
      'THỰC HÀNH',
      'SẢN PHẨM SÁNG TẠO CỦA HỌC SINH',
      'GIẢI QUYẾT VẤN ĐỀ THỰC TIỄN',
    ])
  })

  it('opens every section independently and keeps practical sections outside progress', () => {
    const explore = CUBE_LESSON_SECTIONS[0]!
    const discovery = CUBE_LESSON_SECTIONS[1]!
    const practical = CUBE_LESSON_SECTIONS.at(-1)!
    expect(canOpenCubeSection(discovery, lesson.steps, [])).toBe(true)
    expect(canOpenCubeSection(discovery, lesson.steps, cubeSectionStepIds(explore, lesson.steps))).toBe(true)
    expect(practical.progressDomain).toBe('practical')
    expect(isCubeSectionComplete(practical, lesson.steps, lesson.steps.map((step) => step.id))).toBe(false)
    expect(canOpenCubeSection(practical, lesson.steps, lesson.steps.map((step) => step.id))).toBe(true)
  })

  it('keeps the exercise section repeatable without making other sections repeat actions', () => {
    const exercises = CUBE_LESSON_SECTIONS.find((section) => section.id === 'practice')!
    const formulas = CUBE_LESSON_SECTIONS.find((section) => section.id === 'formula-memory')!
    expect(isCubeSectionRepeatable(formulas)).toBe(false)
    expect(isCubeSectionRepeatable(exercises)).toBe(true)
  })

  it('separates rectangular prism examples and practice without changing other lessons', () => {
    const rectangularPrismLesson = legacyCurriculumAdapter.getCoreLesson('rectangular_prism')!
    const rectangularPrismSections = getLessonSections('rectangular_prism')
    expect(rectangularPrismSections.map((section) => section.id)).toEqual([
      'explore',
      'formula-discovery',
      'formula-memory',
      'examples',
      'practice',
      'real-product',
      'student-products',
      'real-world-problem',
    ])
    expect(rectangularPrismSections.slice(5).every((section) => section.progressDomain === 'practical')).toBe(true)
    expect(cubeSectionForStepId('rectangular_prism:examples', rectangularPrismSections).id).toBe('examples')
    expect(cubeSectionForStepId('rectangular_prism:practice', rectangularPrismSections).id).toBe('practice')
    expect(cubeSectionForStepId(null, rectangularPrismSections, 'practice').id).toBe('practice')
    expect(isCubeSectionRepeatable(rectangularPrismSections[3]!)).toBe(false)
    expect(isCubeSectionRepeatable(rectangularPrismSections[4]!)).toBe(true)
    const beforeExamples = rectangularPrismLesson.steps.filter((step) => !['examples', 'practice'].includes(step.kind)).map((step) => step.id)
    expect(canOpenCubeSection(rectangularPrismSections[4]!, rectangularPrismLesson.steps, beforeExamples, rectangularPrismSections)).toBe(true)
    expect(canOpenCubeSection(rectangularPrismSections[4]!, rectangularPrismLesson.steps, [...beforeExamples, 'rectangular_prism:examples'], rectangularPrismSections)).toBe(true)
    expect(getLessonSections('cylinder')).toHaveLength(8)
    expect(getLessonSections('cube').slice(5).every((section) => section.progressDomain === 'practical')).toBe(true)
  })

  it('maps old bookmarks to canonical section ids without emitting legacy ids', () => {
    expect(canonicalLessonSectionId('examples')).toBe('examples')
    expect(canonicalLessonSectionId('practice')).toBe('practice')
    expect(canonicalLessonSectionId('exercises')).toBe('practice')
    expect(canonicalLessonSectionId('workshop')).toBe('real-product')
    expect(canonicalLessonSectionId('creative-build')).toBe('real-product')
    expect(canonicalLessonSectionId('student-showcase')).toBe('student-products')
    expect(canonicalLessonSectionId('real-world-problem')).toBe('real-world-problem')
    expect(CUBE_LESSON_SECTIONS.some((section) => ['examples-practice', 'exercises', 'workshop', 'creative-build', 'student-showcase'].includes(section.id))).toBe(false)
  })

  it('keeps shared section copy neutral so one shape does not leak into another lesson', () => {
    const sharedCopy = CUBE_LESSON_SECTIONS.map((section) => `${section.prompt} ${section.instruction}`).join(' ')
    expect(sharedCopy).not.toContain('hình hộp chữ nhật')
    expect(sharedCopy).not.toContain('bốn đường chéo của hình lập phương')
  })
})
