export type ManagementApplicationErrorCode =
  | 'REGISTRATION_YEAR_NOT_CONFIGURED'
  | 'CLASSROOM_REQUIRED'
  | 'CLASSROOM_UNAVAILABLE'
  | 'CLASSROOM_YEAR_INVALID'
  | 'PRIMARY_MEMBERSHIP_CONFLICT'
  | 'STUDENT_TEACHER_MISMATCH'
  | 'USERNAME_EXISTS'
  | 'INVITE_UNAVAILABLE'
  | 'RESOURCE_CONFLICT'
  | 'CLASSROOM_OWNER_REQUIRED'
  | 'CLASSROOM_OWNER_INVALID'
  | 'CLASSROOM_CODE_UNAVAILABLE'
  | 'CLASSROOM_NAME_EXISTS'
  | 'CLASSROOM_EXAM_PENDING'
  | 'CLASSROOM_NOT_FOUND'
  | 'CONFIRMATION_MISMATCH'
  | 'CLASSROOM_CHANGED'

export class ManagementApplicationError extends Error {
  constructor(
    readonly code: ManagementApplicationErrorCode,
    readonly status: 400 | 404 | 409 | 422 | 503,
    message: string,
  ) {
    super(message)
    this.name = 'ManagementApplicationError'
  }
}
