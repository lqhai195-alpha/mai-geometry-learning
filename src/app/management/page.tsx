import { redirect } from 'next/navigation'
import { LearningAdminDashboard } from '@/components/admin/LearningAdminDashboard'
import { StudentShell } from '@/components/student/StudentShell'
import { getLearningSession } from '@/lib/learningAuth'

export default async function ManagementPage() {
  const session = await getLearningSession()
  if (!session) redirect('/')
  if (session.mustChangePassword) redirect('/change-password')
  if (session.role !== 'admin' && session.role !== 'teacher') redirect('/dashboard')
  return <StudentShell user={session}><LearningAdminDashboard initialRole={session.role} /></StudentShell>
}
