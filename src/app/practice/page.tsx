import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { SelfPracticeWorkspace } from '@/components/practice/SelfPracticeWorkspace'
import { StudentShell } from '@/components/student/StudentShell'
import { getSignedLearningSession } from '@/lib/learningAuth'
import { isCoreLessonKey } from '@/modules/curriculum/domain/lesson'
import type { PracticeTopicCode, QuestionDifficulty, TeacherQuestionCategory, TeacherQuestionLevel } from '@/modules/assessment/domain/question'

export const metadata: Metadata = {
  title: 'Hôm nay luyện tập gì - Hình khối trong thực tiễn',
  description: 'Tự luyện tối đa 10 câu đã duyệt theo từng chủ đề hình học.',
  robots: { index: false, follow: false },
}

const PRACTICE_TOPICS = new Set<PracticeTopicCode>(['fundamentals', 'structure', 'spatial', 'formula', 'direct_calculation', 'inverse_calculation', 'units_estimation', 'real_world', 'reasoning'])
const DIFFICULTIES = new Set<QuestionDifficulty>(['easy', 'medium', 'hard'])
const TEACHER_LEVELS = new Set<TeacherQuestionLevel>(['nhận biết', 'thông hiểu', 'vận dụng'])
const TEACHER_CATEGORIES = new Set<TeacherQuestionCategory>(['elements', 'surface_area', 'volume'])

export default async function PracticePage({ searchParams }: { searchParams: Promise<{ lesson?: string | string[]; topic?: string | string[]; difficulty?: string | string[]; level?: string | string[]; category?: string | string[] }> }) {
  const session = await getSignedLearningSession()
  if (!session) redirect('/?auth=1&next=%2Fpractice')
  if (session.mustChangePassword) redirect('/change-password')
  if (session.role !== 'student') redirect('/dashboard')
  const params = await searchParams
  const rawLesson = params.lesson
  const lesson = Array.isArray(rawLesson) ? rawLesson[0] : rawLesson
  const rawTopic = Array.isArray(params.topic) ? params.topic[0] : params.topic
  const rawDifficulty = Array.isArray(params.difficulty) ? params.difficulty[0] : params.difficulty
  const rawLevel = Array.isArray(params.level) ? params.level[0] : params.level
  const rawCategory = Array.isArray(params.category) ? params.category[0] : params.category
  const topic = rawTopic && PRACTICE_TOPICS.has(rawTopic as PracticeTopicCode) ? rawTopic as PracticeTopicCode : null
  const difficulty = rawDifficulty && DIFFICULTIES.has(rawDifficulty as QuestionDifficulty) ? rawDifficulty as QuestionDifficulty : null
  const level = rawLevel && TEACHER_LEVELS.has(rawLevel as TeacherQuestionLevel) ? rawLevel as TeacherQuestionLevel : null
  const category = rawCategory && TEACHER_CATEGORIES.has(rawCategory as TeacherQuestionCategory) ? rawCategory as TeacherQuestionCategory : null
  return (
    <StudentShell user={session}>
      <SelfPracticeWorkspace
        selectedLesson={lesson && isCoreLessonKey(lesson) ? lesson : null}
        selectedTopic={topic}
        selectedDifficulty={difficulty}
        selectedLevel={level}
        selectedCategory={category}
      />
    </StudentShell>
  )
}
