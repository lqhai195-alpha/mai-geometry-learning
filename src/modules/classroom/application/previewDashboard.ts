import type { LearningDashboardData } from '../domain/models'

export function getPreviewDashboard(): LearningDashboardData {
  const now = Math.floor(Date.now() / 1000)
  return {
    role: 'preview',
    name: 'Bản xem thử',
    stats: [
      { label: 'Bài học 3D', value: '34', note: 'Khối và mô hình trong thư viện' },
      { label: 'Ví dụ có hướng dẫn', value: '58', note: 'Theo lớp 6 đến lớp 9' },
      { label: 'Luồng lớp học', value: 'MVP', note: 'Dữ liệu minh họa, không phải học sinh thật' },
    ],
    classrooms: [
      { id: 'preview-class', name: 'Hình học 8A', studentCount: 28, assignmentCount: 3, averagePercent: 76 },
      { id: 'preview-class-2', name: 'Ôn tập cuối kỳ', studentCount: 19, assignmentCount: 2, averagePercent: 82 },
    ],
    assignments: [
      {
        id: 'preview-assignment-1', classroomId: 'preview-class', classroomName: 'Hình học 8A',
        title: 'Nhận biết hình lăng trụ', shapeKey: 'triangular_prism',
        instructions: 'Quan sát mô hình, đọc lý thuyết rồi hoàn thành bài luyện tập.',
        dueAt: now + 60 * 60 * 30, status: 'published', completed: false,
      },
      {
        id: 'preview-assignment-2', classroomId: 'preview-class', classroomName: 'Hình học 8A',
        title: 'Thể tích hình chóp', shapeKey: 'square_pyramid',
        instructions: 'Thực hiện thí nghiệm ảo trước khi làm bài.',
        dueAt: now + 60 * 60 * 78, status: 'published', completed: false,
      },
      {
        id: 'preview-assignment-3', classroomId: 'preview-class-2', classroomName: 'Ôn tập cuối kỳ',
        title: 'Diện tích hình trụ', shapeKey: 'cylinder',
        instructions: 'Ôn lại công thức và kiểm tra phần kiến thức còn yếu.',
        dueAt: now - 60 * 60 * 18, status: 'published', completed: true,
      },
    ],
    submissions: [
      { id: 'preview-result-1', studentName: 'Nguyễn Minh Anh', shapeKey: 'cube', score: 8, total: 10, createdAt: now - 3_600 },
      { id: 'preview-result-2', studentName: 'Trần Gia Huy', shapeKey: 'cylinder', score: 7, total: 10, createdAt: now - 7_200 },
      { id: 'preview-result-3', studentName: 'Lê Khánh Linh', shapeKey: 'square_pyramid', score: 9, total: 10, createdAt: now - 12_000 },
    ],
  }
}
