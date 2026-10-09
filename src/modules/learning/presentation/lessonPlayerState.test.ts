import { describe, expect, it } from 'vitest'
import type { LessonStep } from '@/modules/curriculum/domain/lesson'
import {
  canCompleteLessonStep,
  canOpenLessonStep,
  createInitialLessonPlayerState,
  lessonPlayerReducer,
  nextLessonProgress,
  practiceCompletionMode,
} from './lessonPlayerState'

const steps = [
  { id: 'cube:observe', kind: 'observe', title: 'Observe', prompt: '', target: 'model-and-context' },
  { id: 'cube:identify', kind: 'identify', title: 'Identify', prompt: '', targets: ['vertices'] },
  { id: 'cube:manipulate', kind: 'manipulate', title: 'Move', prompt: '', tool: 'geometry-viewer', goal: '' },
] satisfies LessonStep[]

describe('lesson player state', () => {
  it('opens a deep link without marking earlier steps complete', () => {
    const state = createInitialLessonPlayerState(steps, 'cube:manipulate', true)
    expect(state.currentStepId).toBe('cube:manipulate')
    expect(state.completedStepIds).toEqual([])
  })

  it('starts at the first step when deep-link navigation is disabled', () => {
    const state = createInitialLessonPlayerState(steps, 'cube:manipulate')
    expect(state.currentStepId).toBe('cube:observe')
    expect(state.completedStepIds).toEqual([])
  })

  it('advances exactly one step', () => {
    const next = nextLessonProgress({
      steps,
      completedStepIds: ['cube:observe'],
      currentStepId: 'cube:identify',
    })
    expect(next).toEqual({
      currentStepId: 'cube:manipulate',
      completedStepIds: ['cube:observe', 'cube:identify'],
      complete: false,
    })
  })

  it('returns to the learning frontier when a completed step is reviewed', () => {
    const next = nextLessonProgress({
      steps,
      completedStepIds: ['cube:observe', 'cube:identify'],
      currentStepId: 'cube:observe',
    })
    expect(next).toEqual({
      currentStepId: 'cube:manipulate',
      completedStepIds: ['cube:observe', 'cube:identify'],
      complete: false,
    })
  })

  it('opens any known step without requiring earlier steps', () => {
    expect(canOpenLessonStep({ steps, completedStepIds: [], stepId: 'cube:identify' })).toBe(true)
    expect(canOpenLessonStep({ steps, completedStepIds: ['cube:observe'], stepId: 'cube:identify' })).toBe(true)
    expect(canOpenLessonStep({ steps, completedStepIds: [], stepId: 'cube:unknown' })).toBe(false)
  })

  it('records a later step alone and resumes at an unfinished step', () => {
    const next = nextLessonProgress({ steps, completedStepIds: [], currentStepId: 'cube:manipulate' })
    expect(next).toEqual({ currentStepId: 'cube:observe', completedStepIds: ['cube:manipulate'], complete: false })
  })

  it('keeps the prediction while saving progress', () => {
    const initial = createInitialLessonPlayerState(steps)
    const predicted = lessonPlayerReducer(initial, { type: 'set-prediction', value: 'Tăng gấp tám lần' })
    const saving = lessonPlayerReducer(predicted, { type: 'save-started' })
    expect(saving.prediction).toBe('Tăng gấp tám lần')
    expect(saving.saveState).toBe('saving')
  })

  it('allows returning from a completed prediction step without re-entering the answer', () => {
    const predictStep = {
      id: 'cube:predict',
      kind: 'predict',
      title: 'Predict',
      prompt: '',
      responseMode: 'short-text',
    } satisfies LessonStep

    expect(canCompleteLessonStep({
      step: predictStep,
      completedStepIds: [predictStep.id],
      prediction: '',
      completedExampleIds: [],
    })).toBe(true)
  })

  it('allows returning from completed examples after a page reload', () => {
    const exampleStep = {
      id: 'cube:examples',
      kind: 'examples',
      title: 'Examples',
      prompt: '',
      requiredExampleIds: ['example-1'],
    } satisfies LessonStep

    expect(canCompleteLessonStep({
      step: exampleStep,
      completedStepIds: [exampleStep.id],
      prediction: '',
      completedExampleIds: [],
    })).toBe(true)
  })

  it('keeps unfinished prediction and example steps gated', () => {
    const predictStep = {
      id: 'cube:predict',
      kind: 'predict',
      title: 'Predict',
      prompt: '',
      responseMode: 'short-text',
    } satisfies LessonStep
    const exampleStep = {
      id: 'cube:examples',
      kind: 'examples',
      title: 'Examples',
      prompt: '',
      requiredExampleIds: ['example-1'],
    } satisfies LessonStep

    expect(canCompleteLessonStep({
      step: predictStep,
      completedStepIds: [],
      prediction: 'Ngắn',
      completedExampleIds: [],
    })).toBe(false)
    expect(canCompleteLessonStep({
      step: exampleStep,
      completedStepIds: [],
      prediction: '',
      completedExampleIds: [],
    })).toBe(false)
  })

  it('continues after a repeated practice attempt without saving progress again', () => {
    expect(practiceCompletionMode('cube:practice', ['cube:practice'])).toBe('already-complete')
    expect(practiceCompletionMode('cube:practice', [])).toBe('needs-save')
    expect(practiceCompletionMode(undefined, [])).toBe('unavailable')
  })
})
