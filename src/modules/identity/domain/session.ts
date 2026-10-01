export type LearningRole = 'admin' | 'teacher' | 'student'

export type TeacherTitle = 'thay' | 'co'

export type LearningSession = {
  id: string
  name: string
  username: string
  role: LearningRole
  teacherTitle: TeacherTitle | null
  passwordVersion: number
  mustChangePassword: boolean
}

export type LearningSessionUser = Pick<LearningSession, 'passwordVersion'> & {
  role: string
  status: string
}

export function sessionMatchesUser(
  session: LearningSession,
  user: LearningSessionUser,
): boolean {
  return user.role === session.role
    && user.status === 'active'
    && user.passwordVersion === session.passwordVersion
}
