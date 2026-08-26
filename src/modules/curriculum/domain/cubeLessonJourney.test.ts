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

  it('presents seven sections while retaining the eight stable progress steps', () => {
    expect(CUBE_LESSON_SECTIONS).toHaveLength(7)
    expect(lesson.steps).toHaveLength(8)
    expect(cubeSectionStepIds(CUBE_LESSON_SECTIONS[0]!, lesson.steps)).toEqual([
      'cube:observe',
      'cube:identify',
      'cube:manipulate',
    ])
    expect(cubeSectionForStepId('cube:verify').id).toBe('formula-discovery')
  })

  it('uses the source-aligned seven labels for every shape journey', () => {
    expect(CUBE_LESSON_SECTIONS.map((section) => section.label)).toEqual([
      'KHÁM PHÁ CÁC YẾU TỐ CƠ BẢN',
      'HÌNH THÀNH CÔNG THỨC',
      'GHI NHỚ CÔNG THỨC',
      'VÍ DỤ MINH HỌA – LUYỆN TẬP',
      'THỰC HÀNH TẠO HÌNH KHỐI CƠ BẢN',
      'THỰC HÀNH TẠO SẢN PHẨM THỰC TẾ',
      'SẢN PHẨM SÁNG TẠO CỦA HỌC SINH',
    ])
  })

  it('unlocks knowledge sections in order and keeps practical sections outside progress', () => {
    const explore = CUBE_LESSON_SECTIONS[0]!
    const discovery = CUBE_LESSON_SECTIONS[1]!
    const practical = CUBE_LESSON_SECTIONS.at(-1)!
    expect(canOpenCubeSection(discovery, lesson.steps, [])).toBe(false)
    expect(canOpenCubeSection(discovery, lesson.steps, cubeSectionStepIds(explore, lesson.steps))).toBe(true)
    expect(practical.progressDomain).toBe('practical')
    expect(isCubeSectionComplete(practical, lesson.steps, lesson.steps.map((step) => step.id))).toBe(false)
    expect(canOpenCubeSection(practical, lesson.steps, lesson.steps.map((step) => step.id))).toBe(true)
  })

  it('keeps the exercise section repeatable without making other sections repeat actions', () => {
    const exercises = CUBE_LESSON_SECTIONS.find((section) => section.id === 'examples-practice')!
    const formulas = CUBE_LESSON_SECTIONS.find((section) => section.id === 'formula-memory')!
    expect(isCubeSectionRepeatable(formulas)).toBe(false)
    expect(isCubeSectionRepeatable(exercises)).toBe(true)
  })

  it('gives every lesson the same canonical seven-section contract', () => {
    const rectangularPrismSections = getLessonSections('rectangular_prism')
    expect(rectangularPrismSections.map((section) => section.id)).toEqual([
      'explore',
      'formula-discovery',
      'formula-memory',
      'examples-practice',
      'basic-build',
      'real-product',
      'student-products',
    ])
    expect(rectangularPrismSections.slice(5).every((section) => section.progressDomain === 'practical')).toBe(true)
    expect(getLessonSections('cylinder')).toHaveLength(7)
    expect(getLessonSections('cube').slice(5).every((section) => section.progressDomain === 'practical')).toBe(true)
  })

  it('maps old bookmarks to canonical section ids without emitting legacy ids', () => {
    expect(canonicalLessonSectionId('examples')).toBe('examples-practice')
    expect(canonicalLessonSectionId('practice')).toBe('examples-practice')
    expect(canonicalLessonSectionId('exercises')).toBe('examples-practice')
    expect(canonicalLessonSectionId('workshop')).toBe('basic-build')
    expect(canonicalLessonSectionId('creative-build')).toBe('real-product')
    expect(canonicalLessonSectionId('student-showcase')).toBe('student-products')
    expect(CUBE_LESSON_SECTIONS.some((section) => ['examples', 'practice', 'exercises', 'workshop', 'creative-build', 'student-showcase'].includes(section.id))).toBe(false)
  })

  it('keeps shared section copy neutral so one shape does not leak into another lesson', () => {
    const sharedCopy = CUBE_LESSON_SECTIONS.map((section) => `${section.prompt} ${section.instruction}`).join(' ')
    expect(sharedCopy).not.toContain('hình hộp chữ nhật')
    expect(sharedCopy).not.toContain('bốn đường chéo của hình lập phương')
  })
})
