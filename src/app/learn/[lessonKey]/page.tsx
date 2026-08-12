import { notFound } from 'next/navigation'
import { CoreLessonWorkspace } from '@/components/learning/CoreLessonWorkspace'
import { GeoAIHeader } from '@/components/geo-ai/layout/GeoAIHeader'
import { getCoreLesson } from '@/modules/curriculum/application/getLesson'
import { legacyCurriculumAdapter } from '@/modules/curriculum/infrastructure/legacyCurriculumAdapter'

type PageProps = { params: Promise<{ lessonKey: string }> }

export default async function CoreLessonPage({ params }: PageProps) {
  const { lessonKey } = await params
  const lesson = getCoreLesson(legacyCurriculumAdapter, lessonKey)
  if (!lesson) notFound()

  return (
    <>
      <GeoAIHeader />
      <CoreLessonWorkspace lesson={lesson} />
    </>
  )
}
