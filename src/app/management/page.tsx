import { redirect } from 'next/navigation'
import { LearningAdminDashboard } from '@/components/admin/LearningAdminDashboard'
import { ManagementShell } from '@/components/management/ManagementShell'
import { managementSectionFrom } from '@/components/management/types'
import { StudentShell } from '@/components/student/StudentShell'
import { isManagementV2UiEnabled } from '@/core/config/managementV2'
import { getSignedLearningSession } from '@/lib/learningAuth'

export default async function ManagementPage({ searchParams }: { searchParams: Promise<{ section?: string | string[] }> }) {
  const session = await getSignedLearningSession()
  if (!session) redirect('/')
  if (session.mustChangePassword) redirect('/change-password')
  if (session.role !== 'admin' && session.role !== 'teacher') redirect('/dashboard')
  const section = managementSectionFrom((await searchParams).section, session.role)
  if (!isManagementV2UiEnabled()) {
    const legacySection = session.role === 'admin' ? 'teachers' : 'students'
    return <StudentShell user={session}><LearningAdminDashboard initialRole={session.role} section={legacySection} /></StudentShell>
  }
  return (
    <ManagementShell user={session} activeSection={section}>
      <LearningAdminDashboard initialRole={session.role} section={section} />
    </ManagementShell>
  )
}
