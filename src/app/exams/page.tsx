import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { StudentExamWorkspace } from '@/components/exams/StudentExamWorkspace'
import { StudentShell } from '@/components/student/StudentShell'
import { getSignedLearningSession } from '@/lib/learningAuth'

export const metadata: Metadata = {
  title: 'Hôm nay kiểm tra gì - Hình khối trong thực tiễn',
  description: 'Lịch bài kiểm tra theo lớp và kết quả được giáo viên công bố.',
  robots: { index: false, follow: false },
}

export default async function ExamsPage() {
  const session = await getSignedLearningSession()
  if (!session) redirect('/?auth=1&next=%2Fexams')
  if (session.mustChangePassword) redirect('/change-password')
  if (session.role !== 'student') redirect('/dashboard')
  return <StudentShell user={session}><StudentExamWorkspace /></StudentShell>
}
