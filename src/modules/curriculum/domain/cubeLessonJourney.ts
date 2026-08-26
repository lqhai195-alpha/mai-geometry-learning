import type { LessonStep, LessonStepKind } from './lesson'

export const CUBE_LESSON_SECTION_IDS = [
  'explore',
  'formula-discovery',
  'formula-memory',
  'examples-practice',
  'basic-build',
  'real-product',
  'student-products',
] as const

/** Old section ids remain accepted so existing bookmarks continue to resolve. */
export type CubeLessonSectionId = (typeof CUBE_LESSON_SECTION_IDS)[number]
  | 'examples'
  | 'practice'
  | 'creative-build'
  | 'workshop'
  | 'exercises'
  | 'student-showcase'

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
    label: 'KHÁM PHÁ CÁC YẾU TỐ CƠ BẢN',
    title: 'KHÁM PHÁ CÁC YẾU TỐ CƠ BẢN',
    prompt: 'Quan sát, xoay mô hình và gọi đúng tên các yếu tố của hình khối.',
    instruction: 'Nhận diện đỉnh, cạnh, mặt, đường chéo, đường cao, trung đoạn hoặc bán kính theo đúng hình đang học; sau đó đọc nhận xét chính.',
    stepKinds: ['observe', 'identify', 'manipulate'],
  },
  {
    id: 'formula-discovery',
    label: 'HÌNH THÀNH CÔNG THỨC',
    title: 'HÌNH THÀNH CÔNG THỨC',
    prompt: 'Tự dựng công thức bằng bản trải sáu mặt và các lớp khối lập phương đơn vị.',
    instruction: 'Đi lần lượt qua thí nghiệm diện tích xung quanh và thí nghiệm thể tích.',
    stepKinds: ['predict', 'verify'],
  },
  {
    id: 'formula-memory',
    label: 'GHI NHỚ CÔNG THỨC',
    title: 'GHI NHỚ CÔNG THỨC',
    prompt: 'Chốt lại công thức và ý nghĩa của từng đại lượng.',
    instruction: 'Đọc lại công thức diện tích xung quanh và thể tích; phần mở rộng như diện tích toàn phần chỉ hiển thị khi cần.',
    stepKinds: ['explain'],
  },
  {
    id: 'examples-practice',
    label: 'VÍ DỤ MINH HỌA – LUYỆN TẬP',
    title: 'VÍ DỤ MINH HỌA – LUYỆN TẬP',
    prompt: 'Xem ví dụ, làm câu hỏi trắc nghiệm và kiểm tra lại cách giải.',
    instruction: 'Mục này gồm ví dụ có hướng dẫn, câu chọn đáp án và câu có chỗ trống để chọn A/B/C/D; sau khi nộp bài em xem điểm và lời giải.',
    stepKinds: ['examples', 'practice'],
  },
] as const

const PRACTICAL_LESSON_SECTIONS: readonly CubeLessonSection[] = [
  {
    id: 'basic-build',
    label: 'THỰC HÀNH TẠO HÌNH KHỐI CƠ BẢN',
    title: 'THỰC HÀNH TẠO HÌNH KHỐI CƠ BẢN',
    prompt: 'Đo, vẽ mẫu, cắt, gấp và ghép mô hình hình khối đang học bằng bìa.',
    instruction: 'Xem hướng dẫn từng bước, làm đúng thứ tự và tự kiểm tra mô hình sau khi hoàn thành.',
    stepKinds: [],
    progressDomain: 'practical',
  },
  {
    id: 'real-product',
    label: 'THỰC HÀNH TẠO SẢN PHẨM THỰC TẾ',
    title: 'THỰC HÀNH TẠO SẢN PHẨM THỰC TẾ',
    prompt: 'Ứng dụng hình khối đang học để tạo một sản phẩm thực tế theo hướng dẫn.',
    instruction: 'Làm theo từng bước, ghi lại kích thước và giải thích hình khối được sử dụng trong sản phẩm.',
    stepKinds: [],
    progressDomain: 'practical',
  },
  {
    id: 'student-products',
    label: 'SẢN PHẨM SÁNG TẠO CỦA HỌC SINH',
    title: 'SẢN PHẨM SÁNG TẠO CỦA HỌC SINH',
    prompt: 'Nộp hình ảnh hoặc video sản phẩm của em và xem phản hồi riêng từ giáo viên.',
    instruction: 'Đây là khu vực riêng tư của em. Kiểm tra sản phẩm theo danh sách, chọn tệp cần nộp và đọc phản hồi hoặc yêu cầu làm lại từ giáo viên.',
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
  if (value === 'examples' || value === 'practice' || value === 'exercises') return 'examples-practice'
  if (value === 'creative-build') return 'real-product'
  if (value === 'workshop') return 'basic-build'
  if (value === 'student-showcase') return 'student-products'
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
  return canonicalLessonSectionId(section.id) === 'examples-practice'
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
