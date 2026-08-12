import type { CoreLesson, CoreLessonSummary, CurriculumPort } from '../domain/lesson'

export function listCoreLessons(port: CurriculumPort): CoreLessonSummary[] {
  return port.listCoreLessons()
}

export function getCoreLesson(port: CurriculumPort, lessonKey: string): CoreLesson | null {
  return port.getCoreLesson(lessonKey)
}
