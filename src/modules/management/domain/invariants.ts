import type {
  AcademicYearState,
  AssignmentStatus,
  ClassroomMembershipState,
  ClassroomState,
  ClassroomTeacherAssignmentState,
  LatestAttemptMetric,
  LatestAttemptRecord,
  LearningAccountStatus,
  MembershipEndReason,
} from './types'

export type ManagementInvariantCode =
  | 'REGISTRATION_YEAR_CONFLICT'
  | 'REGISTRATION_YEAR_INVALID_STATUS'
  | 'MEMBERSHIP_YEAR_MISMATCH'
  | 'PRIMARY_MEMBERSHIP_CONFLICT'
  | 'MEMBERSHIP_TEACHER_MISMATCH'
  | 'MEMBERSHIP_STATE_INVALID'
  | 'MEMBERSHIP_END_REASON_REQUIRED'
  | 'MEMBERSHIP_RESTORE_FORBIDDEN'
  | 'CLASSROOM_OWNER_STATE_INVALID'
  | 'TEACHER_HANDOFF_REQUIRED'
  | 'ASSIGNMENT_TRANSITION_INVALID'
  | 'TEACHER_PERMANENT_DELETE_FORBIDDEN'

export class ManagementInvariantError extends Error {
  constructor(
    readonly code: ManagementInvariantCode,
    message: string,
  ) {
    super(message)
    this.name = 'ManagementInvariantError'
  }
}

function fail(code: ManagementInvariantCode, message: string): never {
  throw new ManagementInvariantError(code, message)
}

export function assertCanOpenRegistrationYear(
  years: AcademicYearState[],
  targetYearId: string,
): void {
  const target = years.find((year) => year.id === targetYearId)
  if (!target || !['planning', 'active'].includes(target.status)) {
    fail('REGISTRATION_YEAR_INVALID_STATUS', 'Chỉ năm học planning hoặc active mới được mở đăng ký.')
  }

  const conflictingYear = years.find((year) => year.registrationOpen && year.id !== targetYearId)
  if (conflictingYear) {
    fail('REGISTRATION_YEAR_CONFLICT', 'Hệ thống chỉ cho phép một năm học mở đăng ký.')
  }
}

export function assertCanStartPrimaryMembership(input: {
  studentId: string
  studentTeacherId: string
  studentStatus: LearningAccountStatus
  classroom: ClassroomState
  academicYearStatus: AcademicYearState['status']
  academicYearId: string
  existingMemberships: ClassroomMembershipState[]
}): void {
  if (input.studentStatus !== 'active' || input.classroom.status !== 'active'
    || !['planning', 'active'].includes(input.academicYearStatus)) {
    fail('MEMBERSHIP_STATE_INVALID', 'Học sinh, lớp và năm học phải ở trạng thái cho phép xếp lớp.')
  }

  if (input.classroom.academicYearId !== input.academicYearId) {
    fail('MEMBERSHIP_YEAR_MISMATCH', 'Năm học của membership phải trùng với lớp.')
  }

  if (input.classroom.currentTeacherId !== input.studentTeacherId) {
    fail('MEMBERSHIP_TEACHER_MISMATCH', 'Giáo viên phụ trách học sinh phải là chủ sở hữu hiện tại của lớp.')
  }

  const conflict = input.existingMemberships.some((membership) => (
    membership.studentId === input.studentId
    && membership.academicYearId === input.academicYearId
    && membership.status === 'active'
    && membership.isPrimary
  ))
  if (conflict) {
    fail('PRIMARY_MEMBERSHIP_CONFLICT', 'Học sinh đã có lớp chính trong năm học này.')
  }
}

export function endMembership(
  membership: ClassroomMembershipState,
  endedAt: number,
  reason: MembershipEndReason | null,
): ClassroomMembershipState {
  if (membership.status !== 'active') {
    fail('MEMBERSHIP_STATE_INVALID', 'Chỉ membership active mới có thể kết thúc.')
  }
  if (!reason) {
    fail('MEMBERSHIP_END_REASON_REQUIRED', 'Kết thúc membership bắt buộc có lý do.')
  }
  if (endedAt < membership.joinedAt) {
    fail('MEMBERSHIP_STATE_INVALID', 'Thời điểm kết thúc không thể trước thời điểm tham gia.')
  }

  return { ...membership, status: 'ended', endedAt, endReason: reason }
}

export function assertEndedMembershipCannotBeRestored(
  membership: ClassroomMembershipState,
): void {
  if (membership.status === 'ended') {
    fail('MEMBERSHIP_RESTORE_FORBIDDEN', 'Membership đã kết thúc là lịch sử bất biến; hãy tạo membership mới.')
  }
}

export function transferClassroomOwner(input: {
  classroom: ClassroomState
  assignments: ClassroomTeacherAssignmentState[]
  nextTeacherId: string
  actorId: string
  reason: string
  occurredAt: number
  nextAssignmentId: string
}): {
  classroom: ClassroomState
  assignments: ClassroomTeacherAssignmentState[]
} {
  const activeAssignments = input.assignments.filter((assignment) => assignment.endedAt === null)
  if (activeAssignments.length !== 1
    || activeAssignments[0]?.teacherId !== input.classroom.currentTeacherId) {
    fail('CLASSROOM_OWNER_STATE_INVALID', 'Owner hiện tại và ownership period của lớp không nhất quán.')
  }

  const updatedAssignments = input.assignments.map((assignment) => (
    assignment.id === activeAssignments[0]?.id
      ? { ...assignment, endedAt: input.occurredAt }
      : assignment
  ))
  updatedAssignments.push({
    id: input.nextAssignmentId,
    classroomId: input.classroom.id,
    teacherId: input.nextTeacherId,
    startedAt: input.occurredAt,
    endedAt: null,
    changeReason: input.reason,
    changedBy: input.actorId,
  })

  return {
    classroom: { ...input.classroom, currentTeacherId: input.nextTeacherId },
    assignments: updatedAssignments,
  }
}

export function assertTeacherCanArchive(input: {
  activeOrClosedClassroomCount: number
  managedStudentCount: number
}): void {
  if (input.activeOrClosedClassroomCount > 0 || input.managedStudentCount > 0) {
    fail('TEACHER_HANDOFF_REQUIRED', 'Phải bàn giao toàn bộ lớp và học sinh trước khi archive giáo viên.')
  }
}

const assignmentTransitions: Record<AssignmentStatus, AssignmentStatus[]> = {
  draft: ['published', 'archived'],
  published: ['closed', 'archived'],
  closed: ['published', 'archived'],
  archived: [],
}

export function assertAssignmentTransition(from: AssignmentStatus, to: AssignmentStatus): void {
  if (from === to) return
  if (!assignmentTransitions[from].includes(to)) {
    fail('ASSIGNMENT_TRANSITION_INVALID', `Không thể chuyển assignment từ ${from} sang ${to}.`)
  }
}

export function calculateLatestAttemptMetric(input: {
  activeStudentIds: string[]
  attempts: LatestAttemptRecord[]
}): LatestAttemptMetric {
  const activeStudents = new Set(input.activeStudentIds)
  const latestByStudentAndUnit = new Map<string, LatestAttemptRecord>()

  for (const attempt of input.attempts) {
    if (!activeStudents.has(attempt.studentId) || attempt.total <= 0) continue
    const key = `${attempt.studentId}\u0000${attempt.unitKey}`
    const current = latestByStudentAndUnit.get(key)
    if (!current || attempt.createdAt > current.createdAt
      || (attempt.createdAt === current.createdAt && attempt.id > current.id)) {
      latestByStudentAndUnit.set(key, attempt)
    }
  }

  const scoresByStudent = new Map<string, number[]>()
  for (const attempt of latestByStudentAndUnit.values()) {
    const scores = scoresByStudent.get(attempt.studentId) ?? []
    scores.push((attempt.score / attempt.total) * 10)
    scoresByStudent.set(attempt.studentId, scores)
  }

  const studentAverages = [...scoresByStudent.values()].map((scores) => (
    scores.reduce((sum, score) => sum + score, 0) / scores.length
  ))
  const classroomAverage10 = studentAverages.length === 0
    ? null
    : studentAverages.reduce((sum, score) => sum + score, 0) / studentAverages.length

  return {
    classroomAverage10,
    learnerWithDataCount: studentAverages.length,
    activeMemberCount: activeStudents.size,
    coverage: { numerator: studentAverages.length, denominator: activeStudents.size },
  }
}

export function assertTeacherCanPermanentlyDelete(input: {
  classroomOwnershipCount: number
  managedStudentHistoryCount: number
  assignmentCount: number
  learningResourceCount: number
}): void {
  if (Object.values(input).some((count) => count > 0)) {
    fail('TEACHER_PERMANENT_DELETE_FORBIDDEN', 'Giáo viên đã có lịch sử nghiệp vụ nên chỉ được archive.')
  }
}
