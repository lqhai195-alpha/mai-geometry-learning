import type { LearningDashboardData } from '../domain/models'

export function getPreviewDashboard(): LearningDashboardData {
  const now = Math.floor(Date.now() / 1000)
  return {
    role: 'preview',
    name: 'Minh Anh',
    stats: [
      { label: 'Bài học 3D', value: '9', note: 'Đã chuẩn hóa theo tài liệu Khối 7–9' },
      { label: 'Khối đang học', value: '7–9', note: 'Một lộ trình xuyên suốt theo tài liệu mới' },
      { label: 'Bài đã hoàn thành', value: '1/3', note: 'Dữ liệu minh họa cho bản xem thử' },
    ],
    classrooms: [
      { id: 'preview-class', name: 'Lộ trình Hình học 7–9', studentCount: 1, assignmentCount: 2, averagePercent: 80 },
    ],
    assignments: [
      {
        id: 'preview-assignment-1', classroomId: 'preview-class', classroomName: 'Khối 7',
        title: 'Khám phá hình lăng trụ đứng tam giác', shapeKey: 'triangular_prism',
        instructions: 'Quan sát mô hình, đọc lý thuyết rồi hoàn thành bài luyện tập.',
        dueAt: now + 60 * 60 * 30, status: 'published', completed: false,
      },
      {
        id: 'preview-assignment-2', classroomId: 'preview-class', classroomName: 'Khối 8',
        title: 'Tính thể tích hình chóp tứ giác đều', shapeKey: 'square_pyramid',
        instructions: 'Thực hiện thí nghiệm ảo trước khi làm bài.',
        dueAt: now + 60 * 60 * 78, status: 'published', completed: false,
      },
      {
        id: 'preview-assignment-3', classroomId: 'preview-class', classroomName: 'Khối 9',
        title: 'Ôn diện tích xung quanh hình trụ', shapeKey: 'cylinder',
        instructions: 'Ôn lại công thức và kiểm tra phần kiến thức còn yếu.',
        dueAt: now - 60 * 60 * 18, status: 'published', completed: true,
      },
    ],
    submissions: [
      { id: 'preview-result-1', shapeKey: 'cylinder', score: 8, total: 10, createdAt: now - 3_600 },
      { id: 'preview-result-2', shapeKey: 'cube', score: 7, total: 10, createdAt: now - 7_200 },
      { id: 'preview-result-3', shapeKey: 'rectangular_prism', score: 9, total: 10, createdAt: now - 12_000 },
    ],
    resume: {
      lessonKey: 'triangular_prism',
      assignmentId: null,
      currentStepId: 'triangular_prism:manipulate',
      percent: 29,
      href: '/learn/triangular_prism?step=triangular_prism%3Amanipulate',
    },
  }
}
