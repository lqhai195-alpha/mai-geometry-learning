import { CoreLessonCatalog } from '@/components/learning/CoreLessonCatalog'
import { GeoAIHeader } from '@/components/geo-ai/layout/GeoAIHeader'
import { listCoreLessons } from '@/modules/curriculum/application/getLesson'
import { legacyCurriculumAdapter } from '@/modules/curriculum/infrastructure/legacyCurriculumAdapter'

export default function LearnPage() {
  return (
    <>
      <GeoAIHeader />
      <CoreLessonCatalog lessons={listCoreLessons(legacyCurriculumAdapter)} />
    </>
  )
}
