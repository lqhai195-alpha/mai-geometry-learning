import { NextResponse } from 'next/server'
import { getCoreLesson } from '@/modules/curriculum/application/getLesson'
import { legacyCurriculumAdapter } from '@/modules/curriculum/infrastructure/legacyCurriculumAdapter'

export const runtime = 'nodejs'

type Context = { params: Promise<{ lessonKey: string }> }

export async function GET(_request: Request, context: Context): Promise<Response> {
  const { lessonKey } = await context.params
  const lesson = getCoreLesson(legacyCurriculumAdapter, lessonKey)
  if (!lesson) return NextResponse.json({ error: 'Không tìm thấy bài học.' }, { status: 404 })
  return NextResponse.json({ lesson })
}
