import type { GeometryModel, GeometrySpec, VirtualExperiment } from '@/types/geo-ai'

export const CORE_LESSON_KEYS = [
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

export type CoreLessonKey = (typeof CORE_LESSON_KEYS)[number]
export type LessonBand = 'grade-7' | 'grade-8' | 'grade-9'
export type LessonShapeKind = 'polyhedron' | 'curved'
export const CORE_LESSON_REVISION = 3

export const LESSON_STEP_KINDS = [
  'observe',
  'identify',
  'manipulate',
  'predict',
  'verify',
  'explain',
  'examples',
  'practice',
] as const

export type LessonStepKind = (typeof LESSON_STEP_KINDS)[number]

interface LessonStepBase {
  id: string
  kind: LessonStepKind
  title: string
  prompt: string
}

export type LessonStep =
  | (LessonStepBase & { kind: 'observe'; target: 'model-and-context' })
  | (LessonStepBase & { kind: 'identify'; targets: Array<'vertices' | 'edges' | 'faces' | 'characteristics'> })
  | (LessonStepBase & { kind: 'manipulate'; tool: 'geometry-viewer'; goal: string })
  | (LessonStepBase & { kind: 'predict'; responseMode: 'short-text' })
  | (LessonStepBase & { kind: 'verify'; experiment: VirtualExperiment })
  | (LessonStepBase & { kind: 'explain'; formulaIds: string[] })
  | (LessonStepBase & { kind: 'examples'; requiredExampleIds: string[] })
  | (LessonStepBase & { kind: 'practice'; blueprint: 'standard' })

export interface LessonFormula {
  id: string
  label: string
  description: string
  plainText: string
  latex: string
}

export interface LessonObjectGroup {
  label: string
  items: string[]
}

export interface GuidedExample {
  id: string
  title: string
  description: string
  difficulty: 'basic' | 'intermediate' | 'advanced'
  prompt: string
  params: Record<string, number>
  givenParams: string[]
  learningGoal?: string
  question?: string
  hints?: string[]
  solutionSteps?: string[]
  takeaway?: string
  visualAsset?: string
  required?: boolean
  sourceReference?: string
}

export interface CoreLessonSummary {
  key: CoreLessonKey
  revision: number
  title: string
  shortTitle: string
  kind: LessonShapeKind
  band: LessonBand
  description: string
  primaryFormula: string | null
  exampleCount: number
  hasExperiment: boolean
  stepCount: number
}

export interface CoreLesson extends CoreLessonSummary {
  topology: {
    vertices: number
    edges: number
    faces: number
  }
  recognition: string[]
  objects: LessonObjectGroup[]
  formulas: LessonFormula[]
  examples: GuidedExample[]
  geometry: GeometryModel
  defaultSpec: GeometrySpec
  experiment: VirtualExperiment | null
  steps: LessonStep[]
  source: {
    adapter: 'legacy-geometry-library'
    reviewStatus: 'reviewed-for-go-live'
  }
}

export interface CurriculumPort {
  listCoreLessons(): CoreLessonSummary[]
  getCoreLesson(key: string): CoreLesson | null
}

export function isCoreLessonKey(value: string): value is CoreLessonKey {
  return (CORE_LESSON_KEYS as readonly string[]).includes(value)
}

export function lessonStepId(lessonKey: CoreLessonKey, kind: LessonStepKind): string {
  return `${lessonKey}:${kind}`
}
