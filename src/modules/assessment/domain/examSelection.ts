import type { CreateClassroomExam } from './exam'
import { isCoreLessonKey } from '@/modules/curriculum/domain/lesson'
import { legacyCurriculumAdapter } from '@/modules/curriculum/infrastructure/legacyCurriculumAdapter'

export function validateClassroomExamContents(config: CreateClassroomExam, classroomGrade: number | null) {
  const shapeKeys = [...new Set(config.shapeKeys)]
  if (shapeKeys.some((shapeKey) => !isCoreLessonKey(shapeKey))) {
    return { error: 'Có nội dung không thuộc chương trình Khối 7-9.', status: 400 } as const
  }
  const grades = new Set(shapeKeys.map((shapeKey) => {
    const band = legacyCurriculumAdapter.getCoreLesson(shapeKey)?.band
    return band === 'grade-7' ? 7 : band === 'grade-8' ? 8 : 9
  }))
  if (grades.size !== 1) return { error: 'Các nội dung trong một đề phải thuộc cùng một khối.', status: 422 } as const
  const expectedGrade = [...grades][0]!
  if (classroomGrade && classroomGrade !== expectedGrade) {
    return { error: `Nội dung đã chọn thuộc Khối ${expectedGrade}, không phù hợp lớp này.`, status: 422 } as const
  }
  return { shapeKeys, expectedGrade } as const
}
