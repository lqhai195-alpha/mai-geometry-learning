import { getLearningSession } from '@/lib/learningAuth'
import { redirect } from 'next/navigation'

export default async function LearningAdminPage() {
  const session = await getLearningSession()
  if (!session) redirect('/')
  if (session.mustChangePassword) redirect('/change-password')
  if (session.role !== 'admin') redirect('/dashboard')
  redirect('/management')
}
