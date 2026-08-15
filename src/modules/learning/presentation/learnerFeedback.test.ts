import { describe, expect, it } from 'vitest'
import {
  learnerDisplayName,
  lessonSectionActionLabel,
  lessonSectionCompletionMessage,
  lessonSectionReadyMessage,
} from './learnerFeedback'

describe('learner feedback', () => {
  it('uses a compact familiar name in learning messages', () => {
    expect(learnerDisplayName('Nguyễn Minh Anh')).toBe('Minh Anh')
    expect(lessonSectionCompletionMessage('Khám phá', 'Nguyễn Minh Anh')).toBe('Minh Anh, em đã hoàn thành phần khám phá.')
  })

  it('describes the exact learning action instead of a generic completion', () => {
    expect(lessonSectionActionLabel('formula-discovery')).toBe('Chốt cách hình thành')
    expect(lessonSectionReadyMessage({ sectionId: 'examples', completedExamples: 2, totalExamples: 3 }))
      .toBe('em đã xem 2/3 ví dụ. Hãy xem đủ trước khi luyện tập.')
  })
})

