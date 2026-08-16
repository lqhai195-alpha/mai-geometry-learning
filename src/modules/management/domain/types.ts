export type AcademicYearStatus = 'planning' | 'active' | 'closed' | 'archived'
export type ClassroomStatus = 'planning' | 'active' | 'closed' | 'archived'
export type MembershipStatus = 'active' | 'ended'
export type AssignmentStatus = 'draft' | 'published' | 'closed' | 'archived'
export type LearningAccountStatus = 'active' | 'archived'

export type MembershipEndReason =
  | 'moved_class'
  | 'transferred_teacher'
  | 'student_archived'
  | 'classroom_closed'
  | 'academic_year_rollover'
  | 'admin_correction'
  | 'privacy_deletion'

export type MembershipSource =
  | 'self_registration'
  | 'teacher_assignment'
  | 'admin_assignment'
  | 'transfer'
  | 'academic_year_rollover'
  | 'restore_assignment'
  | 'legacy_migration'

export interface AcademicYearState {
  id: string
  status: AcademicYearStatus
  registrationOpen: boolean
}

export interface ClassroomState {
  id: string
  academicYearId: string
  currentTeacherId: string
  status: ClassroomStatus
}

export interface ClassroomMembershipState {
  id: string
  studentId: string
  classroomId: string
  academicYearId: string
  isPrimary: boolean
  status: MembershipStatus
  joinedAt: number
  endedAt: number | null
  endReason: MembershipEndReason | null
}

export interface ClassroomTeacherAssignmentState {
  id: string
  classroomId: string
  teacherId: string
  startedAt: number
  endedAt: number | null
  changeReason: string
  changedBy: string
}

export interface LatestAttemptRecord {
  id: string
  studentId: string
  unitKey: string
  score: number
  total: number
  createdAt: number
}

export interface LatestAttemptMetric {
  classroomAverage10: number | null
  learnerWithDataCount: number
  activeMemberCount: number
  coverage: {
    numerator: number
    denominator: number
  }
}
