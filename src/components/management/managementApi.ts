import type {
  ManagementOverview,
  StudentDetails,
  TemporaryCredential,
} from './managementModels'

export class ManagementApiError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message)
    this.name = 'ManagementApiError'
  }
}

type ManagementFetcher = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>

async function readResponse(response: Response, fallback: string): Promise<Record<string, unknown>> {
  const data = await response.json().catch(() => ({})) as Record<string, unknown>
  if (!response.ok) {
    throw new ManagementApiError(typeof data.error === 'string' ? data.error : fallback, typeof data.code === 'string' ? data.code : undefined)
  }
  return data
}

export async function loadManagementOverview(fetcher: ManagementFetcher = fetch): Promise<ManagementOverview> {
  const response = await fetcher('/api/management/overview', { cache: 'no-store' })
  const data = await readResponse(response, 'Không tải được dữ liệu quản lý.')
  return data.overview as ManagementOverview
}

export type AccountPayload = {
  kind: 'teacher' | 'student'
  mode: 'create' | 'edit'
  id?: string
  payload: Record<string, unknown>
}

export async function saveManagementAccount(input: AccountPayload, fetcher: ManagementFetcher = fetch): Promise<{
  credential: TemporaryCredential | null
}> {
  const endpoint = input.kind === 'teacher'
    ? input.mode === 'create' ? '/api/management/teachers' : `/api/management/teachers/${input.id}`
    : input.mode === 'create' ? '/api/management/students' : `/api/management/students/${input.id}`
  const data = await readResponse(await fetcher(endpoint, {
    method: input.mode === 'create' ? 'POST' : 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input.payload),
  }), 'Chưa lưu được thông tin tài khoản.')
  if (input.mode !== 'create') return { credential: null }
  const created = (input.kind === 'teacher' ? data.teacher : data.student) as { name: string; username: string; teacherCode?: string }
  return {
    credential: {
      name: created.name,
      username: created.username,
      password: typeof data.temporaryPassword === 'string' ? data.temporaryPassword : undefined,
      teacherCode: input.kind === 'teacher' ? created.teacherCode : undefined,
      teacherInvite: input.kind === 'teacher' && typeof data.teacherInvite === 'object' && data.teacherInvite
        ? String((data.teacherInvite as { token?: unknown }).token ?? '') || undefined
        : undefined,
      inviteExpiresAt: input.kind === 'teacher' && typeof data.teacherInvite === 'object' && data.teacherInvite
        ? Number((data.teacherInvite as { expiresAt?: unknown }).expiresAt ?? 0) || undefined
        : undefined,
    },
  }
}

export async function resetManagedPassword(
  target: { id: string; name: string; username: string },
  fetcher: ManagementFetcher = fetch,
): Promise<TemporaryCredential> {
  const data = await readResponse(await fetcher(`/api/management/users/${target.id}/reset-password`, { method: 'POST' }), 'Không đặt lại được mật khẩu.')
  return {
    name: target.name,
    username: target.username,
    password: typeof data.temporaryPassword === 'string' ? data.temporaryPassword : undefined,
  }
}

export async function issueTeacherInvite(
  teacher: { name: string; username: string; id: string },
  fetcher: ManagementFetcher = fetch,
): Promise<TemporaryCredential> {
  const data = await readResponse(await fetcher(`/api/management/teachers/${teacher.id}/invites`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ expiryDays: 30, maxUses: 100 }),
  }), 'Chưa tạo được mã mời.')
  const invite = data.invite as { token?: unknown; expiresAt?: unknown } | undefined
  return {
    name: teacher.name,
    username: teacher.username,
    teacherInvite: typeof invite?.token === 'string' ? invite.token : undefined,
    inviteExpiresAt: typeof invite?.expiresAt === 'number' ? invite.expiresAt : undefined,
  }
}

export type LifecycleAction =
  | { kind: 'student-discard'; id: string; name: string; body: { confirmation: string } }
  | { kind: 'student-archive'; id: string; name: string; body: { reason: string } }
  | { kind: 'student-restore'; id: string; name: string; body: { username: string } }
  | { kind: 'student-transfer'; id: string; name: string; body: { newTeacherId: string; reason: string } }
  | { kind: 'student-purge'; id: string; name: string; body: { confirmation: string } }
  | { kind: 'teacher-archive'; id: string; name: string; body: { reason: string; replacementTeacherId: string | null } }
  | { kind: 'teacher-restore'; id: string; name: string }
  | { kind: 'teacher-discard'; id: string; name: string; body: { confirmation: string } }

export type DeletionReview = { canDelete: boolean; blockers: string[] }

export async function loadDeletionReview(kind: 'student' | 'teacher', id: string, fetcher: ManagementFetcher = fetch): Promise<DeletionReview> {
  const collection = kind === 'student' ? 'students' : 'teachers'
  const data = await readResponse(await fetcher(`/api/management/${collection}/${id}/discard`, { cache: 'no-store' }), 'Không kiểm tra được điều kiện xóa tài khoản.')
  return data.review as DeletionReview
}

export async function executeLifecycleAction(action: LifecycleAction, fetcher: ManagementFetcher = fetch): Promise<void> {
  const isStudent = action.kind.startsWith('student-')
  const endpoint = isStudent
    ? action.kind === 'student-purge' ? `/api/management/students/${action.id}` : `/api/management/students/${action.id}/${action.kind.slice('student-'.length)}`
    : `/api/management/teachers/${action.id}/${action.kind.slice('teacher-'.length)}`
  await readResponse(await fetcher(endpoint, {
    method: action.kind === 'student-purge' || action.kind.endsWith('-discard') ? 'DELETE' : 'POST',
    headers: 'body' in action ? { 'Content-Type': 'application/json' } : undefined,
    body: 'body' in action ? JSON.stringify(action.body) : undefined,
  }), 'Chưa hoàn tất được thao tác tài khoản.')
}

export async function loadStudentDetails(studentId: string, fetcher: ManagementFetcher = fetch): Promise<StudentDetails> {
  const data = await readResponse(await fetcher(`/api/management/students/${studentId}`, { cache: 'no-store' }), 'Không tải được chi tiết học sinh.')
  return data.details as StudentDetails
}
