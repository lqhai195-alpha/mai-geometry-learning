import type { Metadata } from 'next'
import { LearningDashboard } from '@/components/dashboard/LearningDashboard'
import { StudentShell } from '@/components/student/StudentShell'
import { getSignedLearningSession } from '@/lib/learningAuth'
import { redirect } from 'next/navigation'

export const metadata: Metadata = {
  title: 'Hôm nay học gì - Hình khối trong thực tiễn',
  description: 'Chọn bài học hình khối theo đúng hành trình Toán 7-9.',
  robots: { index: false, follow: false },
}

export default async function DashboardPage() {
  const session = await getSignedLearningSession()
  if (!session) redirect('/')
  if (session.mustChangePassword) redirect('/change-password')
  return <StudentShell user={session}><LearningDashboard /></StudentShell>
}
