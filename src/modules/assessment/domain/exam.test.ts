import { describe, expect, it } from 'vitest'
import { classroomExamEffectiveStatus, createClassroomExamSchema, examAttemptDeadline, parseClassroomExamShapeKeys } from './exam'

describe('classroom exam timing', () => {
  it('derives scheduled, open and closed states from server time', () => {
    expect(classroomExamEffectiveStatus({ status: 'scheduled', openAt: 100, closeAt: 200, now: 99 })).toBe('scheduled')
    expect(classroomExamEffectiveStatus({ status: 'scheduled', openAt: 100, closeAt: 200, now: 100 })).toBe('open')
    expect(classroomExamEffectiveStatus({ status: 'open', openAt: 100, closeAt: 200, now: 200 })).toBe('closed')
  })

  it('shortens the attempt when a student starts near the class close time', () => {
    expect(examAttemptDeadline({ startedAt: 150, durationSeconds: 80, closeAt: 200 })).toBe(200)
    expect(examAttemptDeadline({ startedAt: 110, durationSeconds: 50, closeAt: 200 })).toBe(160)
  })

  it('validates configurable question count, duration, type, form and contents', () => {
    expect(createClassroomExamSchema.safeParse({
      title: 'Kiểm tra tổng hợp',
      shapeKeys: ['cube', 'rectangular_prism'],
      questionCount: 15,
      teacherLevel: 'thông hiểu',
      teacherCategory: 'surface_area',
      openAt: 100,
      closeAt: 500,
      durationMinutes: 30,
      resultDetailLevel: 'full_review',
    }).success).toBe(true)
    expect(createClassroomExamSchema.safeParse({
      title: 'Kiểm tra tổng hợp',
      shapeKeys: [],
      questionCount: 4,
      teacherLevel: 'hard',
      openAt: 100,
      closeAt: 500,
      durationMinutes: 30,
    }).success).toBe(false)
    expect(createClassroomExamSchema.safeParse({
      title: 'Kiểm tra tổng hợp', shapeKeys: ['cube'], questionCount: 10,
      teacherLevel: 'hard', openAt: 100, closeAt: 500, durationMinutes: 30,
    }).success).toBe(false)
  })

  it('reads multi-shape metadata and falls back for legacy exams', () => {
    expect(parseClassroomExamShapeKeys('["cube","rectangular_prism"]', 'cube')).toEqual(['cube', 'rectangular_prism'])
    expect(parseClassroomExamShapeKeys(null, 'cone')).toEqual(['cone'])
  })
})
