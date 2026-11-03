import type { TeacherQuestionCategory } from './question'

export const TEACHER_LEVEL_LABELS: Record<string, string> = {
  'nhận biết': 'Mức độ nhận biết',
  'thông hiểu': 'Mức độ thông hiểu',
  'vận dụng': 'Mức độ vận dụng',
}

const CATEGORY_LABELS: Record<TeacherQuestionCategory, string> = {
  elements: 'Yếu tố cơ bản',
  surface_area: 'Tính diện tích xung quanh',
  volume: 'Tính thể tích',
}

export function teacherCategoryLabel(shapeKey: string, category: string): string {
  if (category === 'surface_area') {
    if (shapeKey === 'cylinder') return 'Tính diện tích xung quanh, diện tích toàn phần'
    if (shapeKey === 'sphere') return 'Diện tích mặt cầu'
  }
  if (category === 'volume' && shapeKey === 'sphere') return 'Thể tích hình cầu'
  return CATEGORY_LABELS[category as TeacherQuestionCategory] ?? category
}

export function teacherSourceCategoryLabel(
  shapeKey: string,
  category: string,
  raw: string | null | undefined,
  _questionId: string,
): string {
  const sourceLabel = raw?.replace(/\s+/g, ' ').trim()
  if (sourceLabel?.toLocaleLowerCase('vi').startsWith('tổng hợp thể tích')) {
    return sourceLabel.charAt(0).toLocaleUpperCase('vi') + sourceLabel.slice(1)
  }
  return teacherCategoryLabel(shapeKey, category)
}
