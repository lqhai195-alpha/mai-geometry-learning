import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { StudentExamWorkspace } from '@/components/exams/StudentExamWorkspace'
import { StudentShell } from '@/components/student/StudentShell'
import { getSignedLearningSession } from '@/lib/learningAuth'

export const metadata: Metadata = {
  title: 'Làm bài kiểm tra - Hình khối trong thực tiễn',
  robots: { index: false, follow: false },
}

export default async function ExamPlayerPage({ params }: { params: Promise<{ examId: string }> }) {
  const session = await getSignedLearningSession()
  if (!session) redirect('/?auth=1&next=%2Fexams')
  if (session.mustChangePassword) redirect('/change-password')
  if (session.role !== 'student') redirect('/dashboard')
  const { examId } = await params
  return <StudentShell user={session}><StudentExamWorkspace examId={examId} /></StudentShell>
}
