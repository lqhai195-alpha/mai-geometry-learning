import { isPublicPreview } from '@/core/config/appMode'
import type { LearningSession } from '@/modules/identity/domain/session'
import type { LearningDashboardData } from '../domain/models'
import { getPreviewDashboard } from './previewDashboard'
import {
  getAdminDashboard,
  getStudentDashboard,
  getTeacherDashboard,
} from '../infrastructure/dashboardRepository'

/** Application boundary for dashboard assembly; routes should not choose repositories by role. */
export async function getDashboardForSession(
  session: LearningSession | null,
): Promise<LearningDashboardData | null> {
  if (isPublicPreview()) return getPreviewDashboard()
  if (!session) return null

  if (session.role === 'admin') return getAdminDashboard(session)
  if (session.role === 'teacher') return getTeacherDashboard(session)
  return getStudentDashboard(session)
}
