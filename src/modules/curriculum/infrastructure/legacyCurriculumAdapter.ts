import shapesDatabase from '@/lib/geo-ai/data/shapes-data.seed'
import type { ExampleDef, ShapeData } from '@/lib/geo-ai/data/types'
import { normalizeStudentExamples } from '@/lib/geo-ai/data/curriculum'
import { GeometryEngine } from '@/lib/geo-ai/geometry-engine'
import { specFromFallback } from '@/db/shapeRecord'
import { CONE_VOLUME_EXPERIMENT } from '@/lib/geo-ai/experiments/coneVolume'
import { CUBE_VOLUME_EXPERIMENT } from '@/lib/geo-ai/experiments/cubeVolume'
import { CYLINDER_VOLUME_EXPERIMENT } from '@/lib/geo-ai/experiments/cylinderVolume'
import { PYRAMID_VOLUME_EXPERIMENT } from '@/lib/geo-ai/experiments/pyramidVolume'
import { RECTANGULAR_PRISM_VOLUME_EXPERIMENT } from '@/lib/geo-ai/experiments/rectangularPrismVolume'
import { SPHERE_VOLUME_EXPERIMENT } from '@/lib/geo-ai/experiments/sphereVolume'
import { TRIANGULAR_PRISM_VOLUME_EXPERIMENT } from '@/lib/geo-ai/experiments/triangularPrismVolume'
import { QUADRILATERAL_PRISM_VOLUME_EXPERIMENT } from '@/lib/geo-ai/experiments/quadrilateralPrismVolume'
import type { VirtualExperiment } from '@/types/geo-ai'
import {
  CORE_LESSON_KEYS,
  CORE_LESSON_REVISION,
  isCoreLessonKey,
  lessonStepId,
  type CoreLesson,
  type CoreLessonKey,
  type CoreLessonSummary,
  type CurriculumPort,
  type GuidedExample,
  type LessonStep,
} from '../domain/lesson'
import { GRADE_7_9_LESSON_PROFILES } from '../domain/grade79Curriculum'
import { SOURCE_OBJECTS, SOURCE_RECOGNITION } from '../domain/sourceAlignedLessonContent'
import { CUBE_GUIDED_EXAMPLES, REQUIRED_CUBE_EXAMPLE_IDS } from '../domain/cubeExamples'
import { RECTANGULAR_PRISM_GUIDED_EXAMPLES, REQUIRED_RECTANGULAR_PRISM_EXAMPLE_IDS } from '../domain/rectangularPrismExamples'
import { TRIANGULAR_PRISM_GUIDED_EXAMPLES, REQUIRED_TRIANGULAR_PRISM_EXAMPLE_IDS } from '../domain/triangularPrismExamples'
import { QUADRILATERAL_PRISM_GUIDED_EXAMPLES, REQUIRED_QUADRILATERAL_PRISM_EXAMPLE_IDS } from '../domain/quadrilateralPrismExamples'
import { TRIANGULAR_PYRAMID_GUIDED_EXAMPLES, REQUIRED_TRIANGULAR_PYRAMID_EXAMPLE_IDS } from '../domain/triangularPyramidExamples'
import { SQUARE_PYRAMID_GUIDED_EXAMPLES, REQUIRED_SQUARE_PYRAMID_EXAMPLE_IDS } from '../domain/squarePyramidExamples'
import {
  CYLINDER_GUIDED_EXAMPLES,
  CYLINDER_OBJECTS,
  CYLINDER_RECOGNITION,
  REQUIRED_CYLINDER_EXAMPLE_IDS,
} from '../domain/cylinderLessonContent'
import {
  CONE_GUIDED_EXAMPLES,
  CONE_OBJECTS,
  CONE_RECOGNITION,
  REQUIRED_CONE_EXAMPLE_IDS,
} from '../domain/coneLessonContent'
import {
  REQUIRED_SPHERE_EXAMPLE_IDS,
  SPHERE_GUIDED_EXAMPLES,
  SPHERE_OBJECTS,
  SPHERE_RECOGNITION,
} from '../domain/sphereLessonContent'

type LegacyDatabase = {
  shapes: Record<string, ShapeData>
  examples: ExampleDef[]
}

const legacyDatabase = shapesDatabase as unknown as LegacyDatabase

const GUIDED_EXAMPLES: Partial<Record<CoreLessonKey, readonly GuidedExample[]>> = {
  cube: CUBE_GUIDED_EXAMPLES,
  rectangular_prism: RECTANGULAR_PRISM_GUIDED_EXAMPLES,
  triangular_prism: TRIANGULAR_PRISM_GUIDED_EXAMPLES,
  quadrilateral_prism: QUADRILATERAL_PRISM_GUIDED_EXAMPLES,
  triangular_pyramid: TRIANGULAR_PYRAMID_GUIDED_EXAMPLES,
  square_pyramid: SQUARE_PYRAMID_GUIDED_EXAMPLES,
  cylinder: CYLINDER_GUIDED_EXAMPLES,
  cone: CONE_GUIDED_EXAMPLES,
  sphere: SPHERE_GUIDED_EXAMPLES,
}

const REQUIRED_GUIDED_EXAMPLE_IDS: Partial<Record<CoreLessonKey, readonly string[]>> = {
  cube: REQUIRED_CUBE_EXAMPLE_IDS,
  rectangular_prism: REQUIRED_RECTANGULAR_PRISM_EXAMPLE_IDS,
  triangular_prism: REQUIRED_TRIANGULAR_PRISM_EXAMPLE_IDS,
  quadrilateral_prism: REQUIRED_QUADRILATERAL_PRISM_EXAMPLE_IDS,
  triangular_pyramid: REQUIRED_TRIANGULAR_PYRAMID_EXAMPLE_IDS,
  square_pyramid: REQUIRED_SQUARE_PYRAMID_EXAMPLE_IDS,
  cylinder: REQUIRED_CYLINDER_EXAMPLE_IDS,
  cone: REQUIRED_CONE_EXAMPLE_IDS,
  sphere: REQUIRED_SPHERE_EXAMPLE_IDS,
}

const CURATED_RECOGNITION: Partial<Record<CoreLessonKey, readonly string[]>> = {
  cylinder: CYLINDER_RECOGNITION,
  cone: CONE_RECOGNITION,
  sphere: SPHERE_RECOGNITION,
}

const CURATED_OBJECTS: Partial<Record<CoreLessonKey, readonly { label: string; items: readonly string[] }[]>> = {
  cylinder: CYLINDER_OBJECTS,
  cone: CONE_OBJECTS,
  sphere: SPHERE_OBJECTS,
}

const CURATED_TOPOLOGY: Partial<Record<CoreLessonKey, CoreLesson['topology']>> = {
  cylinder: { vertices: 0, edges: 0, faces: 3 },
  cone: { vertices: 1, edges: 0, faces: 2 },
  sphere: { vertices: 0, edges: 0, faces: 1 },
}

const EXPERIMENTS: Partial<Record<CoreLessonKey, VirtualExperiment>> = {
  rectangular_prism: RECTANGULAR_PRISM_VOLUME_EXPERIMENT,
  cube: CUBE_VOLUME_EXPERIMENT,
  triangular_prism: TRIANGULAR_PRISM_VOLUME_EXPERIMENT,
  quadrilateral_prism: QUADRILATERAL_PRISM_VOLUME_EXPERIMENT,
  triangular_pyramid: PYRAMID_VOLUME_EXPERIMENT,
  square_pyramid: PYRAMID_VOLUME_EXPERIMENT,
  cylinder: CYLINDER_VOLUME_EXPERIMENT,
  cone: CONE_VOLUME_EXPERIMENT,
  sphere: SPHERE_VOLUME_EXPERIMENT,
}

function buildLessonSteps(input: {
  key: CoreLessonKey
  title: string
  recognition: string[]
  formulas: CoreLesson['formulas']
  experiment: VirtualExperiment | null
}): LessonStep[] {
  const steps: LessonStep[] = [
    {
      id: lessonStepId(input.key, 'observe'),
      kind: 'observe',
      title: 'Quan sát và liên hệ',
      prompt: `Quan sát ${input.title.toLowerCase()} trong mô hình và tìm một vật thể có hình dạng tương tự.`,
      target: 'model-and-context',
    },
    {
      id: lessonStepId(input.key, 'identify'),
      kind: 'identify',
      title: 'Nhận biết cấu trúc',
      prompt: input.recognition[0] ?? `Chỉ ra các yếu tố đặc trưng của ${input.title.toLowerCase()}.`,
      targets: ['vertices', 'edges', 'faces', 'characteristics'],
    },
    {
      id: lessonStepId(input.key, 'manipulate'),
      kind: 'manipulate',
      title: 'Thao tác với mô hình',
      prompt: `Xoay, phóng to và chọn từng thành phần của ${input.title.toLowerCase()} để kiểm tra nhận định vừa nêu.`,
      tool: 'geometry-viewer',
      goal: 'Nhận diện đúng các thành phần và quan hệ hình học trước khi dùng công thức.',
    },
    {
      id: lessonStepId(input.key, 'predict'),
      kind: 'predict',
      title: 'Dự đoán quy luật',
      prompt: 'Nếu thay đổi một kích thước của hình, đại lượng diện tích hoặc thể tích sẽ thay đổi thế nào?',
      responseMode: 'short-text',
    },
  ]

  if (input.experiment) {
    steps.push({
      id: lessonStepId(input.key, 'verify'),
      kind: 'verify',
      title: 'Kiểm chứng bằng thí nghiệm',
      prompt: input.experiment.frames[0]?.narration ?? 'Theo dõi thí nghiệm để kiểm tra dự đoán.',
      experiment: input.experiment,
    })
  }

  steps.push(
    {
      id: lessonStepId(input.key, 'explain'),
      kind: 'explain',
      title: 'Giải thích bằng công thức',
      prompt: 'Nối kết quả quan sát với công thức và giải thích ý nghĩa của từng đại lượng.',
      formulaIds: input.formulas.map((formula) => formula.id),
    },
    {
      id: lessonStepId(input.key, 'examples'),
      kind: 'examples',
      title: 'Ví dụ có hướng dẫn',
      prompt: 'Đi từng bước qua các ví dụ rồi tự nói lại điều em vừa hiểu.',
      requiredExampleIds: [...(REQUIRED_GUIDED_EXAMPLE_IDS[input.key] ?? [])],
    },
    {
      id: lessonStepId(input.key, 'practice'),
      kind: 'practice',
      title: 'Luyện tập và tự kiểm tra',
      prompt: 'Vận dụng điều vừa khám phá vào bộ câu hỏi chuẩn của bài học.',
      blueprint: 'standard',
    },
  )
  return steps
}

function primaryFormula(shape: ShapeData): { text: string; latex: string } | null {
  return shape.formulas.volume
    ?? shape.formulas.area
    ?? shape.formulas.surfaceArea
    ?? shape.formulas.lateralArea
    ?? null
}

function buildLesson(key: CoreLessonKey): CoreLesson | null {
  const shape = legacyDatabase.shapes[key]
  const meta = GRADE_7_9_LESSON_PROFILES[key]
  if (!shape || !shape.lessonContent) return null

  const defaultSpec = specFromFallback(shape.fallbackSpec)
  const curatedExamples = GUIDED_EXAMPLES[key]
  const examples = curatedExamples
    ? [...curatedExamples]
    : normalizeStudentExamples(legacyDatabase.examples)
      .filter((example) => example.shapeKey === key)
      .map((example) => ({
        id: example.id,
        title: example.title,
        description: example.description,
        difficulty: example.level,
        prompt: example.prompt,
        params: example.params ?? {},
        givenParams: example.givenParams ?? [],
      }))
  const experiment = EXPERIMENTS[key] ?? null
  const recognition = [...(SOURCE_RECOGNITION[key] ?? CURATED_RECOGNITION[key] ?? shape.lessonContent.recognition)]
  const lessonObjects = SOURCE_OBJECTS[key]
    ?? CURATED_OBJECTS[key]
    ?? shape.lessonContent.objects.map((group) => ({ label: group.category, items: group.items }))
  const formulas = meta.formulas.map((formula) => ({ ...formula }))
  const steps = buildLessonSteps({ key, title: meta.title, recognition, formulas, experiment })

  return {
    key,
    revision: CORE_LESSON_REVISION,
    title: meta.title,
    shortTitle: meta.shortTitle,
    kind: shape.type === 'curved' ? 'curved' : 'polyhedron',
    band: meta.band,
    description: meta.description,
    primaryFormula: meta.formulas.find((formula) => formula.id === 'volume')?.plainText
      ?? primaryFormula(shape)?.text
      ?? null,
    exampleCount: examples.length,
    hasExperiment: experiment !== null,
    stepCount: steps.length,
    topology: CURATED_TOPOLOGY[key] ?? {
      vertices: shape.topology.vertices,
      edges: shape.topology.edges,
      faces: shape.topology.faces,
    },
    recognition,
    objects: lessonObjects.map((group) => ({
      label: group.label,
      items: [...group.items],
    })),
    formulas,
    examples,
    geometry: GeometryEngine.build(defaultSpec),
    defaultSpec,
    experiment,
    steps,
    source: {
      adapter: 'legacy-geometry-library',
      reviewStatus: 'reviewed-for-go-live',
    },
  }
}

export const legacyCurriculumAdapter: CurriculumPort = {
  listCoreLessons(): CoreLessonSummary[] {
    return CORE_LESSON_KEYS.flatMap((key) => {
      const lesson = buildLesson(key)
      if (!lesson) return []
      const { topology: _topology, recognition: _recognition, objects: _objects, formulas: _formulas, examples: _examples,
        geometry: _geometry, defaultSpec: _defaultSpec, experiment: _experiment, steps: _steps, source: _source, ...summary } = lesson
      return [summary]
    })
  },

  getCoreLesson(key: string): CoreLesson | null {
    return isCoreLessonKey(key) ? buildLesson(key) : null
  },
}
