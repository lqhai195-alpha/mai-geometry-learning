import { notFound, redirect } from 'next/navigation'
import { CoreLessonWorkspace } from '@/components/learning/CoreLessonWorkspace'
import { CubeLessonPlayer } from '@/components/student/CubeLessonPlayer'
import { InteractiveLessonPlayer } from '@/components/student/InteractiveLessonPlayer'
import { StudentShell } from '@/components/student/StudentShell'
import { getCoreLesson } from '@/modules/curriculum/application/getLesson'
import { legacyCurriculumAdapter } from '@/modules/curriculum/infrastructure/legacyCurriculumAdapter'
import { getSignedLearningSession } from '@/lib/learningAuth'
import { isPublicPreview } from '@/core/config/appMode'
import { isInteractiveLessonKey } from '@/modules/learning/presentation/interactiveLessonProfile'
import { runtimeEnvValue } from '@/core/config/runtimeEnv'

type PageProps = {
  params: Promise<{ lessonKey: string }>
  searchParams: Promise<{ step?: string; section?: string; tab?: string; assignment?: string }>
}

export default async function CoreLessonPage({ params, searchParams }: PageProps) {
  const { lessonKey } = await params
  const query = await searchParams
  const lesson = getCoreLesson(legacyCurriculumAdapter, lessonKey)
  if (!lesson) notFound()
  const user = await getSignedLearningSession()
  const aiTutorEnabled = !isPublicPreview() && runtimeEnvValue('AI_TUTOR_ENABLED') === 'true' && Boolean(runtimeEnvValue('DEEPSEEK_API_KEY'))
  if (!isPublicPreview() && !user) {
    const next = `/learn/${lessonKey}${query.step || query.section || query.tab || query.assignment
      ? `?${new URLSearchParams({
          ...(query.step ? { step: query.step } : {}),
          ...(query.section ? { section: query.section } : {}),
          ...(query.tab ? { tab: query.tab } : {}),
          ...(query.assignment ? { assignment: query.assignment } : {}),
        }).toString()}`
      : ''}`
    redirect(`/?auth=1&next=${encodeURIComponent(next)}`)
  }
  if (!isPublicPreview() && user?.mustChangePassword) redirect('/change-password')

  if (lesson.key === 'cube') {
    return (
      <StudentShell user={user}>
        <CubeLessonPlayer
          lesson={lesson}
          requestedStepId={query.step}
          requestedSectionId={query.section}
          requestedTabId={query.tab}
          assignmentId={query.assignment}
          user={user}
          aiTutorEnabled={aiTutorEnabled}
        />
      </StudentShell>
    )
  }

  if (isInteractiveLessonKey(lesson.key)) {
    return (
      <StudentShell user={user}>
        <InteractiveLessonPlayer
          lesson={lesson}
          requestedStepId={query.step}
          requestedSectionId={query.section}
          requestedTabId={query.tab}
          assignmentId={query.assignment}
          user={user}
          aiTutorEnabled={aiTutorEnabled}
        />
      </StudentShell>
    )
  }

  return (
    <StudentShell user={user}>
      <CoreLessonWorkspace lesson={lesson} />
    </StudentShell>
  )
}
