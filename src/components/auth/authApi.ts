export type LearningUser = {
  id: string
  name: string
  username: string
  role: 'admin' | 'teacher' | 'student'
  teacherTitle?: 'thay' | 'co' | null
  mustChangePassword: boolean
}

export type EnrollmentClassroom = {
  id: string
  name: string
  gradeLevel: number
}

export type TeacherLookupResult = {
  name?: string
  academicYearLabel?: string
  classrooms: EnrollmentClassroom[]
  classSelectionEnabled: boolean
}

export class AuthApiError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message)
    this.name = 'AuthApiError'
  }
}

type AuthFetcher = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>

export function normalizeEnrollmentCredential(value: string): string {
  const trimmed = value.trim()
  return /^[\d\s-]+$/.test(trimmed) ? trimmed.replace(/[\s-]+/g, '') : trimmed
}

export function isEnrollmentCredential(value: string): boolean {
  return /^[1-9]\d{3}$/.test(value)
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
  return response.json().catch(() => ({})) as Promise<Record<string, unknown>>
}

export async function lookupTeacherEnrollment(
  credential: string,
  options: RequestInit = {},
  fetcher: AuthFetcher = fetch,
): Promise<TeacherLookupResult> {
  const response = await fetcher('/api/auth/enrollment-options', {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    body: JSON.stringify({ teacherCode: credential }),
  })
  const data = await readJson(response)
  if (!response.ok) throw new AuthApiError('Không tra cứu được mã giáo viên.', typeof data.code === 'string' ? data.code : undefined)
  return {
    name: typeof data.teacher === 'object' && data.teacher && 'displayName' in data.teacher
      ? String((data.teacher as { displayName?: unknown }).displayName ?? '')
      : undefined,
    academicYearLabel: typeof data.academicYear === 'object' && data.academicYear && 'label' in data.academicYear
      ? String((data.academicYear as { label?: unknown }).label ?? '')
      : undefined,
    classrooms: Array.isArray(data.classrooms) ? data.classrooms as EnrollmentClassroom[] : [],
    classSelectionEnabled: data.classSelectionEnabled === true,
  }
}

export async function submitAuth(
  mode: 'login' | 'register',
  payload: Record<string, unknown>,
  fetcher: AuthFetcher = fetch,
): Promise<LearningUser> {
  const response = await fetcher(`/api/auth/${mode}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await readJson(response)
  if (!response.ok) throw new AuthApiError(typeof data.error === 'string' ? data.error : 'Không đăng nhập được.')
  return data.user as LearningUser
}

export async function logoutLearningUser(fetcher: AuthFetcher = fetch): Promise<void> {
  await fetcher('/api/auth/logout', { method: 'POST' })
}

export async function changeLearningPassword(password: string, fetcher: AuthFetcher = fetch): Promise<void> {
  const response = await fetcher('/api/auth/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  })
  const data = await readJson(response)
  if (!response.ok) throw new AuthApiError(typeof data.error === 'string' ? data.error : 'Không đổi được mật khẩu.')
}

export async function loadLearningUser(fetcher: AuthFetcher = fetch): Promise<LearningUser | null> {
  const response = await fetcher('/api/auth/me', { cache: 'no-store' })
  if (!response.ok) return null
  const data = await readJson(response)
  return (data.user as LearningUser | null | undefined) ?? null
}
