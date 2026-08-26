import type { CubeLessonSectionId } from '@/modules/curriculum/domain/cubeLessonJourney'

export function learnerDisplayName(name?: string | null): string | null {
  const words = name?.trim().split(/\s+/).filter(Boolean) ?? []
  if (words.length === 0) return null
  if (words[0]?.toLocaleLowerCase('vi-VN') === 'học' && words[1]?.toLocaleLowerCase('vi-VN') === 'sinh') {
    return words.join(' ')
  }
  if (words.length <= 2) return words.join(' ')
  return words.slice(-2).join(' ')
}

function learnerPrefix(name?: string | null): string {
  const displayName = learnerDisplayName(name)
  return displayName ? `${displayName}, ` : ''
}

export function lessonSectionReadyMessage(input: {
  sectionId: CubeLessonSectionId
  learnerName?: string | null
  completedExamples?: number
  totalExamples?: number
}): string {
  const prefix = learnerPrefix(input.learnerName)
  if (input.sectionId === 'examples-practice' || input.sectionId === 'exercises' || input.sectionId === 'examples' || input.sectionId === 'practice') {
    const completed = input.completedExamples ?? 0
    const total = input.totalExamples ?? 0
    if (completed < total) return `${prefix}em đã xem ${completed}/${total} ví dụ. Hãy xem đủ trước khi làm bài.`
    return `${prefix}em đã xem đủ ví dụ. Sẵn sàng mở phần trắc nghiệm.`
  }
  if (input.sectionId === 'explore') return `${prefix}hãy chốt những thành phần em vừa quan sát.`
  if (input.sectionId === 'formula-discovery') return `${prefix}em đã đi từ mô hình đến công thức.`
  if (input.sectionId === 'formula-memory') return `${prefix}hãy đọc lại công thức một lần trước khi đi tiếp.`
  return 'Sẵn sàng sang phần tiếp theo.'
}

export function lessonSectionCompletionMessage(sectionLabel: string, learnerName?: string | null): string {
  const prefix = learnerPrefix(learnerName)
  return `${prefix}em đã hoàn thành phần ${sectionLabel.toLowerCase()}.`
}

export function lessonSectionActionLabel(sectionId: CubeLessonSectionId, completed = false): string {
  if (completed) return sectionId === 'practice' || sectionId === 'exercises' || sectionId === 'examples-practice' ? 'Làm lượt luyện mới' : 'Phần đã hoàn thành'
  if (sectionId === 'explore') return 'Chốt phần khám phá'
  if (sectionId === 'formula-discovery') return 'Chốt cách hình thành'
  if (sectionId === 'formula-memory') return 'Đã ghi nhớ công thức'
  if (sectionId === 'examples') return 'Đến phần luyện tập'
  if (sectionId === 'practice' || sectionId === 'exercises' || sectionId === 'examples-practice') return 'Mở phần trắc nghiệm'
  return 'Xem phần tiếp theo'
}

export function lessonSectionRepeatMessage(sectionId: CubeLessonSectionId): string | null {
  if (sectionId === 'practice' || sectionId === 'exercises' || sectionId === 'examples-practice') {
    return 'Bài học đã hoàn thành. Em có thể luyện lại với một bộ 10 câu khác.'
  }
  return null
}
