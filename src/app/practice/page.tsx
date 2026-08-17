import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { SelfPracticeWorkspace } from '@/components/practice/SelfPracticeWorkspace'
import { StudentShell } from '@/components/student/StudentShell'
import { getSignedLearningSession } from '@/lib/learningAuth'
import { isCoreLessonKey } from '@/modules/curriculum/domain/lesson'

export const metadata: Metadata = {
  title: 'Luyện tập - Hình học 3D',
  description: 'Tự luyện đề 10 câu theo từng chủ đề hình học.',
  robots: { index: false, follow: false },
}

export default async function PracticePage({ searchParams }: { searchParams: Promise<{ lesson?: string | string[] }> }) {
  const session = await getSignedLearningSession()
  if (!session) redirect('/?auth=1&next=%2Fpractice')
  if (session.mustChangePassword) redirect('/change-password')
  if (session.role !== 'student') redirect('/dashboard')
  const rawLesson = (await searchParams).lesson
  const lesson = Array.isArray(rawLesson) ? rawLesson[0] : rawLesson
  return (
    <StudentShell user={session}>
      <SelfPracticeWorkspace selectedLesson={lesson && isCoreLessonKey(lesson) ? lesson : null} />
    </StudentShell>
  )
}
