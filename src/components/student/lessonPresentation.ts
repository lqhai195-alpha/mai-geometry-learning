import type { CoreLesson } from '@/modules/curriculum/domain/lesson'
import type { CubeLessonSection } from '@/modules/curriculum/domain/cubeLessonJourney'
import { getInteractiveLessonProfile } from '@/modules/learning/presentation/interactiveLessonProfile'

export function lessonSectionInstruction(lesson: CoreLesson, section: CubeLessonSection): string {
  const profile = getInteractiveLessonProfile(lesson.key)
  if (!profile && lesson.key === 'cube') {
    return section.instruction
  }
  if (section.id === 'explore') {
    return profile?.exploreInstruction
      ?? `Nhận diện các thành phần của ${lesson.title.toLowerCase()}.`
  }
  if (section.id === 'formula-memory') {
    if (profile?.family === 'pyramid') {
      return 'Phân biệt nửa chu vi đáy p, trung đoạn d và chiều cao h; chú ý đúng đơn vị đo.'
    }
    if (profile?.family === 'cylinder') {
      return 'Phân biệt bán kính R, chu vi đáy 2πR và chiều cao h; chú ý đúng đơn vị đo.'
    }
    if (profile?.family === 'cone') {
      return 'Phân biệt bán kính R, chiều cao h và đường sinh l; chú ý đúng công thức và đơn vị đo.'
    }
    if (profile?.family === 'sphere') {
      return 'Phân biệt mặt cầu với hình cầu, bán kính R với đường kính 2R; chú ý đúng số mũ và đơn vị đo.'
    }
    return 'Phân biệt diện tích xung quanh, diện tích toàn phần và thể tích; chú ý đúng đơn vị đo.'
  }
  if (section.id === 'formula-discovery' && profile?.family === 'sphere') {
    return 'Đi lần lượt qua thí nghiệm diện tích mặt cầu và thí nghiệm thể tích.'
  }
  if (section.id === 'basic-build' || section.id === 'workshop') {
    return 'Đây là phần mở rộng tự chọn, không bắt buộc để hoàn thành bài lý thuyết.'
  }
  return section.instruction.replace('hình lập phương', lesson.title.toLowerCase())
}

export function lessonSectionPrompt(lesson: CoreLesson, section: CubeLessonSection): string {
  if (section.id === 'explore') {
    return `Xoay mô hình và nhận biết các thành phần của ${lesson.title.toLowerCase()}.`
  }
  if (section.id === 'formula-discovery') {
    if (lesson.key === 'cube') return section.prompt
    const family = getInteractiveLessonProfile(lesson.key)?.family
    if (family === 'pyramid') {
      return 'Tự hình thành công thức từ các mặt bên và thí nghiệm so sánh với lăng trụ cùng đáy.'
    }
    if (family === 'cylinder') {
      return 'Trải mặt xung quanh thành hình chữ nhật và quan sát các lớp tròn xếp theo chiều cao.'
    }
    if (family === 'cone') {
      return 'Trải mặt xung quanh thành hình quạt và so sánh ba lần đổ hình nón với hình trụ cùng đáy, cùng chiều cao.'
    }
    if (family === 'sphere') {
      return 'So sánh diện tích mặt cầu với hình tròn bán kính 2R và thể tích hình cầu với hình trụ ngoại tiếp.'
    }
    return 'Tự hình thành công thức từ các mặt bên và các lớp cắt song song với đáy.'
  }
  if (section.id === 'formula-memory') {
    return 'Chốt công thức, ý nghĩa của từng đại lượng và cách ghi đúng đơn vị đo.'
  }
  if (section.id === 'basic-build' || section.id === 'workshop') {
    return 'Dựng mô hình bằng bìa, đo các kích thước rồi kiểm chứng công thức.'
  }
  return section.prompt.replace('hình lập phương', lesson.title.toLowerCase())
}

export function lessonBandLabel(lesson: CoreLesson): string {
  if (lesson.band === 'grade-8') return 'Toán 8'
  if (lesson.band === 'grade-9') return 'Toán 9'
  return 'Toán 7'
}
