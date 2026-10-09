import type { LessonStep, LessonStepKind } from './lesson'

export const CUBE_LESSON_SECTION_IDS = [
  'explore',
  'formula-discovery',
  'formula-memory',
  'examples',
  'practice',
  'real-product',
  'student-products',
  'real-world-problem',
] as const

/** Old section ids remain accepted so existing bookmarks continue to resolve. */
export type CubeLessonSectionId = (typeof CUBE_LESSON_SECTION_IDS)[number]
  | 'examples-practice'
  | 'basic-build'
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
    label: 'GHI NHỚ KIẾN THỨC',
    title: 'GHI NHỚ KIẾN THỨC',
    prompt: 'Chốt lại công thức và ý nghĩa của từng đại lượng.',
    instruction: 'Đọc lại công thức diện tích xung quanh và thể tích; phần mở rộng như diện tích toàn phần chỉ hiển thị khi cần.',
    stepKinds: ['explain'],
  },
  {
    id: 'examples',
    label: 'VÍ DỤ MINH HỌA',
    title: 'VÍ DỤ MINH HỌA',
    prompt: 'Xem từng ví dụ và cách giải trước khi luyện tập.',
    instruction: 'Xem lời giải của các ví dụ để nhận biết cách áp dụng công thức.',
    stepKinds: ['examples'],
  },
  {
    id: 'practice',
    label: 'LUYỆN TẬP',
    title: 'LUYỆN TẬP',
    prompt: 'Làm câu hỏi trắc nghiệm và kiểm tra lại cách giải.',
    instruction: 'Chọn một bộ câu hỏi, nộp bài rồi xem điểm và lời giải.',
    stepKinds: ['practice'],
  },
] as const

const PRACTICAL_LESSON_SECTIONS: readonly CubeLessonSection[] = [
  {
    id: 'real-product',
    label: 'THỰC HÀNH',
    title: 'THỰC HÀNH',
    prompt: 'Thực hành một sản phẩm theo hướng dẫn của bài học.',
    instruction: 'Xem vật liệu và làm lần lượt các bước hướng dẫn.',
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
  {
    id: 'real-world-problem',
    label: 'GIẢI QUYẾT VẤN ĐỀ THỰC TIỄN',
    title: 'GIẢI QUYẾT VẤN ĐỀ THỰC TIỄN',
    prompt: 'Đọc đề bài giáo viên cung cấp và trình bày cách giải của em.',
    instruction: 'Em có thể gõ lời giải bằng chữ và ký hiệu toán học hoặc gửi tệp bài làm.',
    stepKinds: [],
    progressDomain: 'practical',
  },
] as const

/** Shared sections keep the same learning format across all shapes. */
export const CUBE_LESSON_SECTIONS: readonly CubeLessonSection[] = [
  ...KNOWLEDGE_LESSON_SECTIONS,
  ...PRACTICAL_LESSON_SECTIONS,
] as const

export const RECTANGULAR_PRISM_LESSON_SECTIONS = CUBE_LESSON_SECTIONS

export function getLessonSections(_lessonKey: string): readonly CubeLessonSection[] {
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
  const direct = sections.find((section) => section.id === requestedSectionId)
  if (direct) return direct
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
  if (value === 'examples-practice') return 'examples'
  if (value === 'exercises') return 'practice'
  if (value === 'creative-build' || value === 'basic-build' || value === 'workshop') return 'real-product'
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
  return section.id === 'practice' || section.id === 'examples-practice'
}

export function canOpenCubeSection(
  section: CubeLessonSection,
  _steps: LessonStep[],
  _completedStepIds: string[],
  sections: readonly CubeLessonSection[] = CUBE_LESSON_SECTIONS,
): boolean {
  return sections.some((item) => item.id === section.id)
}
