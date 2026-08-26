import { describe, expect, it } from 'vitest'
import {
  learnerDisplayName,
  lessonSectionActionLabel,
  lessonSectionCompletionMessage,
  lessonSectionReadyMessage,
  lessonSectionRepeatMessage,
} from './learnerFeedback'

describe('learner feedback', () => {
  it('uses a compact familiar name in learning messages', () => {
    expect(learnerDisplayName('Nguyễn Minh Anh')).toBe('Minh Anh')
    expect(learnerDisplayName('Học sinh audit')).toBe('Học sinh audit')
    expect(lessonSectionCompletionMessage('Khám phá', 'Nguyễn Minh Anh')).toBe('Minh Anh, em đã hoàn thành phần khám phá.')
  })

  it('describes the exact learning action instead of a generic completion', () => {
    expect(lessonSectionActionLabel('formula-discovery')).toBe('Chốt cách hình thành')
    expect(lessonSectionActionLabel('formula-discovery', true)).toBe('Phần đã hoàn thành')
    expect(lessonSectionActionLabel('practice', true)).toBe('Làm lượt luyện mới')
    expect(lessonSectionRepeatMessage('practice')).toContain('một bộ 10 câu khác')
    expect(lessonSectionReadyMessage({ sectionId: 'examples', completedExamples: 2, totalExamples: 3 }))
      .toBe('em đã xem 2/3 ví dụ. Hãy xem đủ trước khi làm bài.')
  })
})
