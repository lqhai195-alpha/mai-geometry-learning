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

export class ManagementApplicationError extends Error {
  constructor(
    readonly code: ManagementApplicationErrorCode,
    readonly status: 409 | 422 | 503,
    message: string,
  ) {
    super(message)
    this.name = 'ManagementApplicationError'
  }
}
