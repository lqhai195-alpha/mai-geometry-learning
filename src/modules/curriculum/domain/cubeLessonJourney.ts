import type { LessonStep, LessonStepKind } from './lesson'

export const CUBE_LESSON_SECTION_IDS = [
  'explore',
  'formula-discovery',
  'formula-memory',
  'examples',
  'practice',
  'basic-build',
  'creative-build',
] as const

// `workshop` remains accepted for old bookmarks, but is no longer part of the
// visible journey. The two practical sections replace it for every lesson.
export type CubeLessonSectionId = (typeof CUBE_LESSON_SECTION_IDS)[number] | 'workshop'

export interface CubeLessonSection {
  id: CubeLessonSectionId
  label: string
  title: string
  prompt: string
  instruction: string
  stepKinds: LessonStepKind[]
  optional?: boolean
  progressDomain?: 'knowledge' | 'practical'
}

const KNOWLEDGE_LESSON_SECTIONS: readonly CubeLessonSection[] = [
  {
    id: 'explore',
    label: 'Khám phá',
    title: 'Khám phá hình khối',
    prompt: 'Xoay mô hình, chạm vào từng thành phần và nghe tên gọi.',
    instruction: 'Tìm và gọi đúng các đỉnh, cạnh, mặt, đường cao, đường chéo hoặc bán kính có trên hình đang học.',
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
] as const

const PRACTICAL_LESSON_SECTIONS: readonly CubeLessonSection[] = [
  {
    id: 'basic-build',
    label: 'Xếp khối',
    title: 'Xếp khối cơ bản',
    prompt: 'Đo, vẽ mẫu, cắt, gấp và ghép mô hình hình khối đang học bằng bìa.',
    instruction: 'Xem kỹ hình ở từng bước, làm đúng thứ tự và kiểm tra sản phẩm trước khi nộp.',
    stepKinds: [],
    progressDomain: 'practical',
  },
  {
    id: 'creative-build',
    label: 'Sáng tạo',
    title: 'Thử thách sáng tạo',
    prompt: 'Ứng dụng hình khối đang học để tạo một đồ vật nhỏ có ích hoặc mô hình sáng tạo.',
    instruction: 'Lập kế hoạch kích thước, làm sản phẩm an toàn và giải thích phần hình học em đã sử dụng.',
    stepKinds: [],
    progressDomain: 'practical',
  },
] as const

/** The stable seven-part journey shared by every shape lesson. */
export const CUBE_LESSON_SECTIONS: readonly CubeLessonSection[] = [
  ...KNOWLEDGE_LESSON_SECTIONS,
  ...PRACTICAL_LESSON_SECTIONS,
] as const

// Kept as a named export for existing imports; all lessons now use the same journey.
export const RECTANGULAR_PRISM_LESSON_SECTIONS = CUBE_LESSON_SECTIONS

export function getLessonSections(lessonKey: string): readonly CubeLessonSection[] {
  void lessonKey
  return CUBE_LESSON_SECTIONS
}

export const DEFAULT_CUBE_LESSON_SECTION = CUBE_LESSON_SECTIONS[0]!

export function cubeSectionStepIds(section: CubeLessonSection, steps: LessonStep[]): string[] {
  return section.stepKinds.flatMap((kind) => {
    const step = steps.find((item) => item.kind === kind)
    return step ? [step.id] : []
  })
}

export function cubeSectionForStepId(
  stepId: string | null | undefined,
  sections: readonly CubeLessonSection[] = CUBE_LESSON_SECTIONS,
  requestedSectionId?: string | null,
): CubeLessonSection {
  const requested = sections.find((section) => section.id === requestedSectionId)
  if (requested) return requested
  const kind = stepId?.split(':').at(-1) as LessonStepKind | undefined
  return sections.find((section) => kind && section.stepKinds.includes(kind))
    ?? sections[0]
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
  sections: readonly CubeLessonSection[] = CUBE_LESSON_SECTIONS,
): boolean {
  const index = sections.findIndex((item) => item.id === section.id)
  const firstIncomplete = sections.findIndex((item) => (
    item.progressDomain !== 'practical'
    && !item.optional
    && !isCubeSectionComplete(item, steps, completedStepIds)
  ))
  const frontier = firstIncomplete < 0 ? sections.length - 1 : firstIncomplete
  return index <= frontier
}
