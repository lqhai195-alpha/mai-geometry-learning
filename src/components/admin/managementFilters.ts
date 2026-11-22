export type ManagementAccountStatus = 'all' | 'active' | 'password_pending' | 'archived'
export type StudentResultLevel = 'all' | 'none' | 'below8' | 'support' | 'steady' | 'strong'

type TeacherFilterRecord = {
  name: string
  rawName: string
  username: string
  status: string
  mustChangePassword: boolean
  teacherCode: string | null
  phoneNumber: string | null
  displayPhone: string | null
}

type StudentFilterRecord = {
  name: string
  username: string
  status: string
  mustChangePassword: boolean
  teacherId: string | null
  teacherName: string | null
  averageScore10: number | null
}

export function normalizeManagementSearch(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd')
    .replaceAll('Đ', 'D')
    .toLocaleLowerCase('vi-VN')
    .trim()
}

function matchesQuery(query: string, values: Array<string | null>) {
  const normalizedQuery = normalizeManagementSearch(query)
  if (!normalizedQuery) return true
  return values.some((value) => normalizeManagementSearch(value ?? '').includes(normalizedQuery))
}

function matchesAccountStatus(status: string, mustChangePassword: boolean, filter: ManagementAccountStatus) {
  if (filter === 'password_pending') return status === 'active' && mustChangePassword
  if (filter === 'active') return status === 'active'
  if (filter === 'archived') return status === 'archived'
  return true
}

export function filterManagedTeachers<T extends TeacherFilterRecord>(teachers: T[], query: string, status: ManagementAccountStatus) {
  return teachers.filter((teacher) => (
    matchesQuery(query, [teacher.name, teacher.rawName, teacher.username, teacher.teacherCode, teacher.displayPhone, teacher.phoneNumber])
    && matchesAccountStatus(teacher.status, teacher.mustChangePassword, status)
  ))
}

export function filterManagedStudents<T extends StudentFilterRecord>(students: T[], filters: {
  query: string
  status: ManagementAccountStatus
  teacherId: string
  result: StudentResultLevel
}) {
  return students.filter((student) => {
    if (!matchesQuery(filters.query, [student.name, student.username, student.teacherName])) return false
    if (!matchesAccountStatus(student.status, student.mustChangePassword, filters.status)) return false
    if (filters.teacherId !== 'all' && student.teacherId !== filters.teacherId) return false
    if (filters.result === 'none') return student.averageScore10 === null
    if (filters.result === 'below8') return student.averageScore10 !== null && student.averageScore10 < 8
    if (filters.result === 'support') return student.averageScore10 !== null && student.averageScore10 < 5
    if (filters.result === 'steady') return student.averageScore10 !== null && student.averageScore10 >= 5 && student.averageScore10 < 8
    if (filters.result === 'strong') return student.averageScore10 !== null && student.averageScore10 >= 8
    return true
  })
}

export function paginateManagementItems<T>(items: T[], page: number, pageSize: number) {
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const startIndex = (safePage - 1) * pageSize
  return {
    items: items.slice(startIndex, startIndex + pageSize),
    page: safePage,
    totalPages,
    start: items.length === 0 ? 0 : startIndex + 1,
    end: Math.min(startIndex + pageSize, items.length),
  }
}
