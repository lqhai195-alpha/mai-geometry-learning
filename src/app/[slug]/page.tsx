import { notFound, redirect } from 'next/navigation'
import { isCoreLessonKey } from '@/modules/curriculum/domain/lesson'

export default async function ShapePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!isCoreLessonKey(slug)) notFound()
  redirect(`/learn/${slug}`)
}
