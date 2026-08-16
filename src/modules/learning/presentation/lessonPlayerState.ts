import type { LessonStep } from '@/modules/curriculum/domain/lesson'

export interface LessonPlayerState {
  currentStepId: string
  completedStepIds: string[]
  prediction: string
  saveState: 'idle' | 'saving' | 'saved' | 'error' | 'preview'
  saveMessage: string | null
}

export type LessonPlayerAction =
  | { type: 'hydrate'; currentStepId: string; completedStepIds: string[] }
  | { type: 'go-to-step'; stepId: string }
  | { type: 'set-prediction'; value: string }
  | { type: 'save-started' }
  | { type: 'save-succeeded'; currentStepId: string; completedStepIds: string[]; preview?: boolean; message?: string }
  | { type: 'save-failed'; message: string }

export function createInitialLessonPlayerState(
  steps: LessonStep[],
  requestedStepId?: string | null,
  allowRequestedStep = false,
): LessonPlayerState {
  const requestedIndex = allowRequestedStep && requestedStepId
    ? steps.findIndex((step) => step.id === requestedStepId)
    : 0
  const currentIndex = requestedIndex >= 0 ? requestedIndex : 0
  return {
    currentStepId: steps[currentIndex]?.id ?? '',
    completedStepIds: steps.slice(0, currentIndex).map((step) => step.id),
    prediction: '',
    saveState: 'idle',
    saveMessage: null,
  }
}

export function lessonPlayerReducer(
  state: LessonPlayerState,
  action: LessonPlayerAction,
): LessonPlayerState {
  switch (action.type) {
    case 'hydrate':
      return {
        ...state,
        currentStepId: action.currentStepId,
        completedStepIds: [...action.completedStepIds],
        saveState: 'saved',
        saveMessage: 'Đã khôi phục đúng bước em đang học.',
      }
    case 'go-to-step':
      return { ...state, currentStepId: action.stepId }
    case 'set-prediction':
      return { ...state, prediction: action.value }
    case 'save-started':
      return { ...state, saveState: 'saving', saveMessage: 'Đang lưu tiến độ...' }
    case 'save-succeeded':
      return {
        ...state,
        currentStepId: action.currentStepId,
        completedStepIds: [...action.completedStepIds],
        saveState: action.preview ? 'preview' : 'saved',
        saveMessage: action.message ?? (action.preview ? 'Tiến độ chỉ lưu trong phiên hiện tại.' : 'Đã lưu tiến độ.'),
      }
    case 'save-failed':
      return { ...state, saveState: 'error', saveMessage: action.message }
  }
}

export function canOpenLessonStep(input: {
  steps: LessonStep[]
  completedStepIds: string[]
  stepId: string
}): boolean {
  const stepIndex = input.steps.findIndex((step) => step.id === input.stepId)
  return stepIndex >= 0 && stepIndex <= input.completedStepIds.length
}

export function canCompleteLessonStep(input: {
  step: LessonStep
  completedStepIds: string[]
  prediction: string
  completedExampleIds: string[]
}): boolean {
  if (input.completedStepIds.includes(input.step.id)) return true
  if (input.step.kind === 'predict') return input.prediction.trim().length >= 8
  if (input.step.kind === 'examples') {
    return input.step.requiredExampleIds.every((id) => input.completedExampleIds.includes(id))
  }
  return true
}

export function practiceCompletionMode(
  practiceStepId: string | undefined,
  completedStepIds: string[],
): 'unavailable' | 'already-complete' | 'needs-save' {
  if (!practiceStepId) return 'unavailable'
  return completedStepIds.includes(practiceStepId) ? 'already-complete' : 'needs-save'
}

export function nextLessonProgress(input: {
  steps: LessonStep[]
  completedStepIds: string[]
  currentStepId: string
}): { currentStepId: string; completedStepIds: string[]; complete: boolean } | null {
  const currentIndex = input.steps.findIndex((step) => step.id === input.currentStepId)
  if (currentIndex < 0 || currentIndex > input.completedStepIds.length) return null

  if (currentIndex < input.completedStepIds.length) {
    const frontierStep = input.steps[input.completedStepIds.length] ?? input.steps.at(-1)
    if (!frontierStep) return null
    return {
      currentStepId: frontierStep.id,
      completedStepIds: [...input.completedStepIds],
      complete: input.completedStepIds.length === input.steps.length,
    }
  }

  const currentStep = input.steps[currentIndex]
  if (!currentStep) return null

  const completedStepIds = [...input.completedStepIds, currentStep.id]
  const complete = completedStepIds.length === input.steps.length
  return {
    currentStepId: complete
      ? input.steps.at(-1)?.id ?? currentStep.id
      : input.steps[completedStepIds.length]?.id ?? currentStep.id,
    completedStepIds,
    complete,
  }
}
