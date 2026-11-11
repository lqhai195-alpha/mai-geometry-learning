import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { LearningAdminDashboard } from '@/components/admin/LearningAdminDashboard'
import { ManagementShell } from '@/components/management/ManagementShell'
import { managementSectionFrom, type ManagementSection } from '@/components/management/types'
import { StudentShell } from '@/components/student/StudentShell'
import { isManagementV2UiEnabled } from '@/core/config/managementV2'
import { getSignedLearningSession } from '@/lib/learningAuth'

const SECTION_TITLES: Record<ManagementSection, string> = {
  overview: 'Tổng quan',
  classrooms: 'Lớp học',
  teachers: 'Giáo viên',
  students: 'Học sinh',
  'student-work': 'Bài làm học sinh',
  exams: 'Bài kiểm tra',
  practice: 'Tự luyện',
  'question-bank': 'Kho đề',
  settings: 'Năm học',
}

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ section?: string | string[] }> }): Promise<Metadata> {
  const session = await getSignedLearningSession()
  const role = session?.role === 'admin' ? 'admin' : 'teacher'
  const section = isManagementV2UiEnabled()
    ? managementSectionFrom((await searchParams).section, role)
    : role === 'admin' ? 'teachers' : 'students'
  return {
    title: `${SECTION_TITLES[section]} · ${role === 'admin' ? 'Quản trị viên' : 'Giáo viên'} | Hình khối trong thực tiễn`,
    robots: { index: false, follow: false },
  }
}

export default async function ManagementPage({ searchParams }: { searchParams: Promise<{ section?: string | string[]; view?: string | string[]; tab?: string; student?: string; submission?: string }> }) {
  const session = await getSignedLearningSession()
  if (!session) redirect('/')
  if (session.mustChangePassword) redirect('/change-password')
  if (session.role !== 'admin' && session.role !== 'teacher') redirect('/dashboard')
  const params = await searchParams
  const section = managementSectionFrom(params.section, session.role)
  const initialStudentView = params.view === 'practical' ? 'practical' : 'all'
  const initialWorkTab = params.tab === 'creative_build' || params.tab === 'real_world' ? params.tab : 'basic_build'
  if (!isManagementV2UiEnabled()) {
    const legacySection = session.role === 'admin' ? 'teachers' : 'students'
    return <StudentShell user={session}><LearningAdminDashboard initialRole={session.role} section={legacySection} initialStudentView={initialStudentView} /></StudentShell>
  }
  return (
    <ManagementShell user={session} activeSection={section}>
      <LearningAdminDashboard initialRole={session.role} section={section} initialStudentView={initialStudentView} initialWorkTab={initialWorkTab} initialWorkStudentId={params.student} initialWorkSubmissionId={params.submission} />
    </ManagementShell>
  )
}
