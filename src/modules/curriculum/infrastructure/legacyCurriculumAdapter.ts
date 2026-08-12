import shapesDatabase from '@/lib/geo-ai/data/shapes-data.seed'
import type { ExampleDef, LessonFormula as LegacyLessonFormula, ShapeData } from '@/lib/geo-ai/data/types'
import { GeometryEngine } from '@/lib/geo-ai/geometry-engine'
import { specFromFallback } from '@/db/shapeRecord'
import { CONE_VOLUME_EXPERIMENT } from '@/lib/geo-ai/experiments/coneVolume'
import { CUBE_VOLUME_EXPERIMENT } from '@/lib/geo-ai/experiments/cubeVolume'
import { CYLINDER_VOLUME_EXPERIMENT } from '@/lib/geo-ai/experiments/cylinderVolume'
import { PYRAMID_VOLUME_EXPERIMENT } from '@/lib/geo-ai/experiments/pyramidVolume'
import { RECTANGULAR_PRISM_VOLUME_EXPERIMENT } from '@/lib/geo-ai/experiments/rectangularPrismVolume'
import { SPHERE_VOLUME_EXPERIMENT } from '@/lib/geo-ai/experiments/sphereVolume'
import { TRIANGULAR_PRISM_VOLUME_EXPERIMENT } from '@/lib/geo-ai/experiments/triangularPrismVolume'
import type { VirtualExperiment } from '@/types/geo-ai'
import {
  CORE_LESSON_KEYS,
  isCoreLessonKey,
  type CoreLesson,
  type CoreLessonKey,
  type CoreLessonSummary,
  type CurriculumPort,
  type LessonBand,
  type LessonFormula,
} from '../domain/lesson'

type LegacyDatabase = {
  shapes: Record<string, ShapeData>
  examples: ExampleDef[]
}

const legacyDatabase = shapesDatabase as unknown as LegacyDatabase

const LESSON_META: Record<CoreLessonKey, { shortTitle: string; band: LessonBand; description: string }> = {
  rectangular_prism: {
    shortTitle: 'Hộp chữ nhật',
    band: 'grade-7',
    description: 'Nhận biết các mặt, cạnh, đỉnh và hiểu thể tích qua cách xếp lớp.',
  },
  cube: {
    shortTitle: 'Lập phương',
    band: 'grade-7',
    description: 'Khám phá cấu trúc đối xứng và các công thức theo độ dài cạnh.',
  },
  triangular_prism: {
    shortTitle: 'Lăng trụ tam giác',
    band: 'grade-8',
    description: 'Liên hệ hai đáy song song với quy tắc thể tích diện tích đáy nhân chiều cao.',
  },
  triangular_pyramid: {
    shortTitle: 'Chóp tam giác',
    band: 'grade-8',
    description: 'Quan sát đỉnh chóp, mặt đáy và các mặt bên trên một mô hình rõ ràng.',
  },
  square_pyramid: {
    shortTitle: 'Chóp tứ giác',
    band: 'grade-8',
    description: 'Hiểu chiều cao, đường cao mặt bên và hệ số một phần ba trong thể tích.',
  },
  cylinder: {
    shortTitle: 'Hình trụ',
    band: 'grade-9',
    description: 'Kết nối hai đáy tròn, mặt xung quanh và công thức thể tích.',
  },
  cone: {
    shortTitle: 'Hình nón',
    band: 'grade-9',
    description: 'Phân biệt bán kính, chiều cao, đường sinh và quan sát thí nghiệm ba lần đổ.',
  },
  sphere: {
    shortTitle: 'Hình cầu',
    band: 'grade-9',
    description: 'Khám phá bán kính, mặt cầu và mối liên hệ thể tích của Archimedes.',
  },
}

const EXPERIMENTS: Partial<Record<CoreLessonKey, VirtualExperiment>> = {
  rectangular_prism: RECTANGULAR_PRISM_VOLUME_EXPERIMENT,
  cube: CUBE_VOLUME_EXPERIMENT,
  triangular_prism: TRIANGULAR_PRISM_VOLUME_EXPERIMENT,
  triangular_pyramid: PYRAMID_VOLUME_EXPERIMENT,
  square_pyramid: PYRAMID_VOLUME_EXPERIMENT,
  cylinder: CYLINDER_VOLUME_EXPERIMENT,
  cone: CONE_VOLUME_EXPERIMENT,
  sphere: SPHERE_VOLUME_EXPERIMENT,
}

function primaryFormula(shape: ShapeData): { text: string; latex: string } | null {
  return shape.formulas.volume
    ?? shape.formulas.area
    ?? shape.formulas.surfaceArea
    ?? shape.formulas.lateralArea
    ?? null
}

function formulaId(label: string, index: number): string {
  return `${label.toLocaleLowerCase('vi-VN').replace(/[^a-z0-9]+/g, '-') || 'formula'}-${index + 1}`
}

function formulaPlainText(shape: ShapeData, item: LegacyLessonFormula): string {
  const title = item.title.toLocaleLowerCase('vi-VN')

  if (title.includes('thể tích')) return shape.formulas.volume?.text ?? item.latex
  if (title.includes('xung quanh')) return shape.formulas.lateralArea?.text ?? item.latex
  if (title.includes('toàn phần')) return shape.formulas.surfaceArea?.text ?? item.latex
  if (title.includes('diện tích')) {
    return shape.formulas.area?.text
      ?? shape.formulas.surfaceArea?.text
      ?? shape.formulas.lateralArea?.text
      ?? item.latex
  }

  return item.latex
}

function mapLessonFormula(
  item: LegacyLessonFormula,
  index: number,
  plainText: string,
): LessonFormula {
  return {
    id: formulaId(item.title, index),
    label: item.title,
    description: item.description,
    plainText,
    latex: item.latex,
  }
}

function buildLesson(key: CoreLessonKey): CoreLesson | null {
  const shape = legacyDatabase.shapes[key]
  const meta = LESSON_META[key]
  if (!shape || !shape.lessonContent) return null

  const defaultSpec = specFromFallback(shape.fallbackSpec)
  const formulas = shape.lessonContent.formulas.map((item, index) =>
    mapLessonFormula(item, index, formulaPlainText(shape, item)),
  )
  const examples = legacyDatabase.examples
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

  return {
    key,
    title: shape.nameVi,
    shortTitle: meta.shortTitle,
    kind: shape.type === 'curved' ? 'curved' : 'polyhedron',
    band: meta.band,
    description: meta.description,
    primaryFormula: primaryFormula(shape)?.text ?? null,
    exampleCount: examples.length,
    hasExperiment: experiment !== null,
    topology: {
      vertices: shape.topology.vertices,
      edges: shape.topology.edges,
      faces: shape.topology.faces,
    },
    recognition: [...shape.lessonContent.recognition],
    objects: shape.lessonContent.objects.map((group) => ({
      label: group.category,
      items: [...group.items],
    })),
    formulas,
    examples,
    geometry: GeometryEngine.build(defaultSpec),
    defaultSpec,
    experiment,
    source: {
      adapter: 'legacy-geometry-library',
      reviewStatus: 'needs-pedagogy-review',
    },
  }
}

export const legacyCurriculumAdapter: CurriculumPort = {
  listCoreLessons(): CoreLessonSummary[] {
    return CORE_LESSON_KEYS.flatMap((key) => {
      const lesson = buildLesson(key)
      if (!lesson) return []
      const { topology: _topology, recognition: _recognition, objects: _objects, formulas: _formulas, examples: _examples,
        geometry: _geometry, defaultSpec: _defaultSpec, experiment: _experiment, source: _source, ...summary } = lesson
      return [summary]
    })
  },

  getCoreLesson(key: string): CoreLesson | null {
    return isCoreLessonKey(key) ? buildLesson(key) : null
  },
}
