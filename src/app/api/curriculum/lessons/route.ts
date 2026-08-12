import { NextResponse } from 'next/server'
import { listCoreLessons } from '@/modules/curriculum/application/getLesson'
import { legacyCurriculumAdapter } from '@/modules/curriculum/infrastructure/legacyCurriculumAdapter'

export const runtime = 'nodejs'

export async function GET(): Promise<Response> {
  return NextResponse.json({ lessons: listCoreLessons(legacyCurriculumAdapter) })
}
