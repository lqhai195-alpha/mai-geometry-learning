import type { LearningSession } from '../domain/session'
import { canAccessManagement } from '../domain/managementAuthorization'
import { getManagedStudentDetails, getManagementOverview } from '../infrastructure/managementRepository'

export type ManagementQueryResult<T> =
  | { ok: true; value: T }
  | { ok: false; status: 401 | 403 | 404; error: string }

export async function loadManagementOverviewForActor(
  actor: LearningSession | null,
): Promise<ManagementQueryResult<Awaited<ReturnType<typeof getManagementOverview>>>> {
  if (!actor) return { ok: false, status: 401, error: 'Bạn cần đăng nhập.' }
  if (!canAccessManagement(actor)) return { ok: false, status: 403, error: 'Tài khoản này không có quyền quản lý học sinh.' }
  return { ok: true, value: await getManagementOverview(actor) }
}

export async function loadManagedStudentForActor(
  actor: LearningSession | null,
  studentId: string,
): Promise<ManagementQueryResult<Exclude<Awaited<ReturnType<typeof getManagedStudentDetails>>, 'forbidden' | null>>> {
  if (!actor) return { ok: false, status: 401, error: 'Bạn cần đăng nhập.' }
  if (!canAccessManagement(actor)) return { ok: false, status: 403, error: 'Tài khoản này không có quyền xem học sinh.' }
  const details = await getManagedStudentDetails(actor, studentId)
  if (details === 'forbidden') return { ok: false, status: 403, error: 'Học sinh này không thuộc phạm vi quản lý.' }
  if (!details) return { ok: false, status: 404, error: 'Không tìm thấy học sinh.' }
  return { ok: true, value: details }
}
