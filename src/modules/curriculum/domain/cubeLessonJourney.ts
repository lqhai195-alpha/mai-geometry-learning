import type { LessonStep, LessonStepKind } from './lesson'

export const CUBE_LESSON_SECTION_IDS = [
  'explore',
  'formula-discovery',
  'formula-memory',
  'exercises',
  'basic-build',
  'real-product',
  'student-showcase',
] as const

/** Old section ids remain accepted so existing bookmarks continue to resolve. */
export type CubeLessonSectionId = (typeof CUBE_LESSON_SECTION_IDS)[number]
  | 'examples'
  | 'practice'
  | 'creative-build'
  | 'workshop'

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
    title: 'Khám phá các yếu tố cơ bản',
    prompt: 'Quan sát, xoay mô hình và gọi đúng tên các yếu tố của hình khối.',
    instruction: 'Nhận diện đỉnh, cạnh, mặt, đường chéo, đường cao, trung đoạn hoặc bán kính theo đúng hình đang học; sau đó đọc nhận xét chính.',
    stepKinds: ['observe', 'identify', 'manipulate'],
  },
  {
    id: 'formula-discovery',
    label: 'Hình thành công thức',
    title: 'Hình thành công thức',
    prompt: 'Tự dựng công thức bằng bản trải sáu mặt và các lớp khối lập phương đơn vị.',
    instruction: 'Đi lần lượt qua thí nghiệm diện tích xung quanh và thí nghiệm thể tích.',
    stepKinds: ['predict', 'verify'],
  },
  {
    id: 'formula-memory',
    label: 'Ghi nhớ công thức',
    title: 'Ghi nhớ công thức',
    prompt: 'Chốt lại công thức và ý nghĩa của từng đại lượng.',
    instruction: 'Đọc lại công thức diện tích xung quanh và thể tích; phần mở rộng như diện tích toàn phần chỉ hiển thị khi cần.',
    stepKinds: ['explain'],
  },
  {
    id: 'exercises',
    label: 'Ví dụ · Luyện tập',
    title: 'Ví dụ minh họa và Luyện tập',
    prompt: 'Xem ví dụ, làm câu hỏi trắc nghiệm và kiểm tra lại cách giải.',
    instruction: 'Mục này gồm ví dụ có hướng dẫn, câu chọn đáp án và câu có chỗ trống để chọn A/B/C/D; sau khi nộp bài em xem điểm và lời giải.',
    stepKinds: ['examples', 'practice'],
  },
] as const

const PRACTICAL_LESSON_SECTIONS: readonly CubeLessonSection[] = [
  {
    id: 'basic-build',
    label: 'Tạo hình cơ bản',
    title: 'Thực hành tạo hình khối cơ bản',
    prompt: 'Đo, vẽ mẫu, cắt, gấp và ghép mô hình hình khối đang học bằng bìa.',
    instruction: 'Xem hướng dẫn từng bước, làm đúng thứ tự và kiểm tra sản phẩm trước khi nộp.',
    stepKinds: [],
    progressDomain: 'practical',
  },
  {
    id: 'real-product',
    label: 'Tạo sản phẩm thực tế',
    title: 'Thực hành tạo sản phẩm thực tế',
    prompt: 'Ứng dụng hình khối đang học để tạo một sản phẩm thực tế theo hướng dẫn.',
    instruction: 'Làm theo từng bước, ghi lại kích thước và giải thích hình khối được sử dụng trong sản phẩm.',
    stepKinds: [],
    progressDomain: 'practical',
  },
  {
    id: 'student-showcase',
    label: 'Sản phẩm sáng tạo',
    title: 'Sản phẩm sáng tạo của học sinh',
    prompt: 'Xem sản phẩm của các bạn để tham khảo cách vận dụng hình khối vào đời sống.',
    instruction: 'Quan sát hình/video, đọc nhận xét và rút ra một ý tưởng em muốn thử; mục này không bắt buộc nộp lại.',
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
  const requestedId = canonicalLessonSectionId(requestedSectionId)
  const requested = sections.find((section) => section.id === requestedId)
  if (requested) return requested
  const kind = stepId?.split(':').at(-1) as LessonStepKind | undefined
  return sections.find((section) => kind && section.stepKinds.includes(kind))
    ?? sections[0]
    ?? DEFAULT_CUBE_LESSON_SECTION
}

export function canonicalLessonSectionId(value?: string | null): CubeLessonSectionId | null {
  if (!value) return null
  if (value === 'examples' || value === 'practice') return 'exercises'
  if (value === 'creative-build') return 'real-product'
  if (value === 'workshop') return 'basic-build'
  return (CUBE_LESSON_SECTION_IDS as readonly string[]).includes(value) ? value as CubeLessonSectionId : null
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
  return canonicalLessonSectionId(section.id) === 'exercises'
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
