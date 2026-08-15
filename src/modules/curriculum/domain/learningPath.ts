import type { CoreLessonKey, CoreLessonSummary, LessonBand } from './lesson'

export interface LearningPathGrade {
  band: LessonBand
  label: string
  title: string
  description: string
  lessonKeys: readonly CoreLessonKey[]
}

export const LEARNING_PATH_GRADES: readonly LearningPathGrade[] = [
  {
    band: 'grade-7',
    label: 'Khối 7',
    title: 'Từ khối hộp đến lăng trụ',
    description: 'Bắt đầu bằng những khối quen thuộc, sau đó mở rộng sang hai họ lăng trụ đứng.',
    lessonKeys: ['rectangular_prism', 'cube', 'triangular_prism', 'quadrilateral_prism'],
  },
  {
    band: 'grade-8',
    label: 'Khối 8',
    title: 'Khám phá hai họ hình chóp',
    description: 'Quan sát đỉnh, đáy, trung đoạn và chiều cao qua hai mô hình chóp đều.',
    lessonKeys: ['triangular_pyramid', 'square_pyramid'],
  },
  {
    band: 'grade-9',
    label: 'Khối 9',
    title: 'Các mặt cong trong không gian',
    description: 'Kết nối hình trụ, hình nón và hình cầu bằng thí nghiệm trực quan.',
    lessonKeys: ['cylinder', 'cone', 'sphere'],
  },
] as const

export function orderLearningPathLessons(lessons: readonly CoreLessonSummary[]): CoreLessonSummary[] {
  const lessonsByKey = new Map(lessons.map((lesson) => [lesson.key, lesson]))
  return LEARNING_PATH_GRADES.flatMap((grade) => (
    grade.lessonKeys.flatMap((lessonKey) => {
      const lesson = lessonsByKey.get(lessonKey)
      return lesson ? [lesson] : []
    })
  ))
}

export function lessonsInLearningPathGrade(
  lessons: readonly CoreLessonSummary[],
  grade: LearningPathGrade,
): CoreLessonSummary[] {
  const lessonsByKey = new Map(lessons.map((lesson) => [lesson.key, lesson]))
  return grade.lessonKeys.flatMap((lessonKey) => {
    const lesson = lessonsByKey.get(lessonKey)
    return lesson ? [lesson] : []
  })
}
