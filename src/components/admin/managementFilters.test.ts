import { describe, expect, it } from 'vitest'
import { filterManagedStudents, filterManagedTeachers, paginateManagementItems } from './managementFilters'

const teachers = [
  { name: 'Cô Phan Thị Mai', rawName: 'Phan Thị Mai', username: 'mai.hinhhoc', status: 'active', mustChangePassword: false, teacherCode: '2048', phoneNumber: '84901234567', displayPhone: '0901 234 567' },
  { name: 'Thầy Nguyễn Văn Nam', rawName: 'Nguyễn Văn Nam', username: 'nam.toan', status: 'active', mustChangePassword: true, teacherCode: '1357', phoneNumber: '84987654321', displayPhone: '0987 654 321' },
  { name: 'Cô Lê Thu Hà', rawName: 'Lê Thu Hà', username: 'ha.toan', status: 'archived', mustChangePassword: false, teacherCode: '2468', phoneNumber: '84911111111', displayPhone: '0911 111 111' },
]

const students = [
  { name: 'Nguyễn Minh Anh', username: 'minhanh', status: 'active', mustChangePassword: false, teacherId: 'teacher-mai', teacherName: 'Cô Phan Thị Mai', averageScore10: 8 },
  { name: 'Trần Gia Bảo', username: 'giabao', status: 'active', mustChangePassword: true, teacherId: 'teacher-nam', teacherName: 'Thầy Nguyễn Văn Nam', averageScore10: 4.5 },
  { name: 'Lê Thu Hà', username: 'lethuha', status: 'active', mustChangePassword: false, teacherId: 'teacher-mai', teacherName: 'Cô Phan Thị Mai', averageScore10: null },
  { name: 'Phạm Minh Khang', username: 'minhkhang', status: 'archived', mustChangePassword: false, teacherId: 'teacher-mai', teacherName: 'Cô Phan Thị Mai', averageScore10: 7 },
]

describe('management filters', () => {
  it('searches Vietnamese names without requiring accents and filters account state', () => {
    expect(filterManagedTeachers(teachers, 'phan thi mai', 'all')).toEqual([teachers[0]])
    expect(filterManagedTeachers(teachers, '', 'active')).toEqual([teachers[0], teachers[1]])
    expect(filterManagedTeachers(teachers, '', 'password_pending')).toEqual([teachers[1]])
    expect(filterManagedTeachers(teachers, '', 'archived')).toEqual([teachers[2]])
  })

  it('combines teacher, status and learning-result filters', () => {
    expect(filterManagedStudents(students, { query: '', status: 'all', teacherId: 'teacher-mai', result: 'strong' })).toEqual([students[0]])
    expect(filterManagedStudents(students, { query: 'bao', status: 'password_pending', teacherId: 'all', result: 'support' })).toEqual([students[1]])
    expect(filterManagedStudents(students, { query: '', status: 'active', teacherId: 'all', result: 'support' })).toEqual([students[1]])
    expect(filterManagedStudents(students, { query: '', status: 'active', teacherId: 'all', result: 'none' })).toEqual([students[2]])
    expect(filterManagedStudents(students, { query: '', status: 'all', teacherId: 'all', result: 'below8' })).toEqual([students[1], students[3]])
    expect(filterManagedStudents(students, { query: '', status: 'archived', teacherId: 'all', result: 'all' })).toEqual([students[3]])
  })

  it('keeps pagination within valid bounds', () => {
    expect(paginateManagementItems([1, 2, 3, 4, 5], 2, 2)).toEqual({ items: [3, 4], page: 2, totalPages: 3, start: 3, end: 4 })
    expect(paginateManagementItems([1, 2, 3], 8, 2)).toEqual({ items: [3], page: 2, totalPages: 2, start: 3, end: 3 })
  })
})
