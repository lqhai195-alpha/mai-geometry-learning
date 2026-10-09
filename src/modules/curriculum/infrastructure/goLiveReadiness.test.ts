import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CANONICAL_QUESTION_BANKS } from '@/modules/assessment/domain/canonicalQuestionBank'
import { getLessonSections } from '@/modules/curriculum/domain/cubeLessonJourney'
import { CORE_LESSON_KEYS, LESSON_STEP_KINDS } from '@/modules/curriculum/domain/lesson'
import { getPracticalActivitiesForLesson } from '@/modules/practical-project/domain/activityRegistry'
import { getLessonFormulaNarration } from '@/modules/learning/presentation/formulaNarrationRegistry'
import { legacyCurriculumAdapter } from './legacyCurriculumAdapter'

describe('nine-shape go-live readiness', () => {
  it.each(CORE_LESSON_KEYS)('%s has a complete learning journey', (lessonKey) => {
    const lesson = legacyCurriculumAdapter.getCoreLesson(lessonKey)
    expect(lesson).not.toBeNull()
    expect(lesson?.source.reviewStatus).toBe('reviewed-for-go-live')
    expect(lesson?.steps.map((step) => step.kind)).toEqual(LESSON_STEP_KINDS)
    expect(getLessonSections(lessonKey).map((section) => section.id)).toEqual([
      'explore',
      'formula-discovery',
      'formula-memory',
      'examples',
      'practice',
      'real-product',
      'student-products',
      'real-world-problem',
    ])

    expect(lesson?.recognition.length).toBeGreaterThanOrEqual(3)
    expect(lesson?.objects.length).toBeGreaterThanOrEqual(2)
    expect(lesson?.formulas.length).toBeGreaterThanOrEqual(2)
    expect(lesson?.examples).toHaveLength(['rectangular_prism', 'cube', 'triangular_prism', 'quadrilateral_prism', 'triangular_pyramid', 'square_pyramid', 'cylinder', 'cone', 'sphere'].includes(lessonKey) ? 2 : 5)
    expect(lesson?.examples.every((example) => (
      example.required
      && Boolean(example.question?.trim())
      && (example.solutionSteps?.length ?? 0) >= (['square_pyramid', 'cylinder'].includes(lessonKey) ? 1 : 2)
      && (['cube', 'triangular_prism', 'quadrilateral_prism', 'triangular_pyramid', 'square_pyramid', 'cylinder', 'cone', 'sphere'].includes(lessonKey) || Boolean(example.takeaway?.trim()))
      && (Boolean(example.visualAsset) || (lessonKey === 'sphere' && example.id === 'sphere-example-radius-10-area-volume') || (lessonKey === 'cylinder' && example.id === 'cylinder-example-water-tank-area-volume') || (lessonKey === 'cone' && example.id === 'cone-example-l13-h12-area-volume'))
      && (!example.visualAsset || existsSync(join(process.cwd(), 'public', example.visualAsset.replace(/^\//, ''))))
    ))).toBe(true)
    expect(lesson?.experiment?.frames.length).toBeGreaterThanOrEqual(2)

    for (const formula of lesson?.formulas ?? []) {
      const narration = getLessonFormulaNarration(lessonKey, formula.id)
      expect(narration).not.toBeNull()
      expect(narration?.speechText.trim().length).toBeGreaterThan(20)
      expect(existsSync(join(process.cwd(), 'public', narration!.audioSrc.replace(/^\//, '')))).toBe(true)
    }

    const questions = CANONICAL_QUESTION_BANKS[lessonKey]
    expect(questions).toHaveLength(200)
    expect(questions.filter((question) => question.difficulty === 'easy')).toHaveLength(80)
    expect(questions.filter((question) => question.difficulty === 'medium')).toHaveLength(80)
    expect(questions.filter((question) => question.difficulty === 'hard')).toHaveLength(40)
    expect(questions.filter((question) => question.type === 'choice_blank')).toHaveLength(50)
    expect(questions.every((question) => Boolean(question.answer) && Boolean(question.explanation?.trim()))).toBe(true)

    const practicalActivities = getPracticalActivitiesForLesson(lessonKey)
    expect(practicalActivities.map((activity) => activity.kind)).toEqual(['basic_build', 'creative_build'])
    expect(practicalActivities.every((activity) => activity.steps.every((step) => Boolean(step.diagram)))).toBe(true)
  })
})
