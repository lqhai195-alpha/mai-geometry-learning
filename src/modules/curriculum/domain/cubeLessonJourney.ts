import type { LessonStep, LessonStepKind } from './lesson'

export const CUBE_LESSON_SECTION_IDS = [
  'explore',
  'formula-discovery',
  'formula-memory',
  'examples',
  'practice',
  'workshop',
] as const

export type CubeLessonSectionId = (typeof CUBE_LESSON_SECTION_IDS)[number]

export interface CubeLessonSection {
  id: CubeLessonSectionId
  label: string
  title: string
  prompt: string
  instruction: string
  stepKinds: LessonStepKind[]
  optional?: boolean
}

export const CUBE_LESSON_SECTIONS: readonly CubeLessonSection[] = [
  {
    id: 'explore',
    label: 'Khám phá',
    title: 'Khám phá hình khối',
    prompt: 'Xoay mô hình ABCD.A′B′C′D′, chạm vào từng thành phần và nghe tên gọi.',
    instruction: 'Tìm đủ đỉnh, cạnh, mặt đáy, mặt bên và bốn đường chéo của hình lập phương.',
    stepKinds: ['observe', 'identify', 'manipulate'],
  },
  {
    id: 'formula-discovery',
    label: 'Hình thành',
    title: 'Hình thành công thức',
    prompt: 'Tự dựng công thức bằng bản trải sáu mặt và các lớp khối lập phương đơn vị.',
    instruction: 'Đi lần lượt qua thí nghiệm diện tích xung quanh và thí nghiệm thể tích.',
    stepKinds: ['predict', 'verify'],
  },
  {
    id: 'formula-memory',
    label: 'Ghi nhớ',
    title: 'Ghi nhớ công thức',
    prompt: 'Chốt công thức, ý nghĩa của cạnh a và cách ghi đúng đơn vị đo.',
    instruction: 'Phân biệt diện tích một mặt, diện tích xung quanh, toàn phần và thể tích.',
    stepKinds: ['explain'],
  },
  {
    id: 'examples',
    label: 'Ví dụ',
    title: 'Ví dụ có hướng dẫn',
    prompt: 'Giải ba tình huống trong tài liệu theo từng lớp gợi ý.',
    instruction: 'Đọc đề, chọn công thức rồi mới mở lời giải từng bước.',
    stepKinds: ['examples'],
  },
  {
    id: 'practice',
    label: 'Luyện tập',
    title: 'Luyện tập trắc nghiệm',
    prompt: 'Hoàn thành đúng 10 câu được chọn ngẫu nhiên từ kho bài tập của chủ đề.',
    instruction: 'Nộp bài để nhận điểm, lời giải từng câu và bài luyện bù theo phần còn yếu.',
    stepKinds: ['practice'],
  },
  {
    id: 'workshop',
    label: 'Thực hành',
    title: 'Xưởng thực hành',
    prompt: 'Chọn một hình khai triển hợp lệ, gấp thử và tạo mẫu in để làm khối bằng bìa.',
    instruction: 'Đây là phần mở rộng tự chọn, không bắt buộc để hoàn thành bài lý thuyết.',
    stepKinds: [],
    optional: true,
  },
] as const

export const DEFAULT_CUBE_LESSON_SECTION = CUBE_LESSON_SECTIONS[0]!

export function cubeSectionStepIds(section: CubeLessonSection, steps: LessonStep[]): string[] {
  return section.stepKinds.flatMap((kind) => {
    const step = steps.find((item) => item.kind === kind)
    return step ? [step.id] : []
  })
}

export function cubeSectionForStepId(stepId: string | null | undefined): CubeLessonSection {
  const kind = stepId?.split(':').at(-1) as LessonStepKind | undefined
  return CUBE_LESSON_SECTIONS.find((section) => kind && section.stepKinds.includes(kind))
    ?? DEFAULT_CUBE_LESSON_SECTION
}

export function isCubeSectionComplete(
  section: CubeLessonSection,
  steps: LessonStep[],
  completedStepIds: string[],
): boolean {
  if (section.optional) return false
  const ids = cubeSectionStepIds(section, steps)
  return ids.length > 0 && ids.every((id) => completedStepIds.includes(id))
}

export function isCubeSectionRepeatable(section: CubeLessonSection): boolean {
  return section.id === 'practice'
}

export function canOpenCubeSection(
  section: CubeLessonSection,
  steps: LessonStep[],
  completedStepIds: string[],
): boolean {
  const index = CUBE_LESSON_SECTIONS.findIndex((item) => item.id === section.id)
  const firstIncomplete = CUBE_LESSON_SECTIONS.findIndex((item) => (
    !item.optional && !isCubeSectionComplete(item, steps, completedStepIds)
  ))
  const frontier = firstIncomplete < 0
    ? CUBE_LESSON_SECTIONS.findIndex((item) => item.id === 'workshop')
    : firstIncomplete
  return index <= frontier
}
