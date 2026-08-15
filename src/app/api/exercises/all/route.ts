import { NextResponse } from 'next/server'
import { db, isDbConfigured } from '@/db/client'
import { exerciseBank, teacherExercises } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { asc, sql } from 'drizzle-orm'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })
  
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ Teacher/Admin mới xem được kho bài tập.' }, { status: auth.status })
  
  // Only allow teacher and admin roles
  if (auth.session.role !== 'teacher' && auth.session.role !== 'admin') {
    return NextResponse.json({ error: 'Chỉ Teacher/Admin mới xem được kho bài tập.' }, { status: 403 })
  }

  const searchParams = new URL(request.url).searchParams
  const filter = searchParams.get('filter') || 'all' // 'all', 'bank', 'teacher'

  try {
    const results: any = {
      exerciseBank: [],
      teacherExercises: [],
    }

    // Fetch from exercise bank (system exercises)
    if (filter === 'all' || filter === 'bank') {
      const bankExercises = await db
        .select({
          id: exerciseBank.id,
          shapeKey: exerciseBank.shapeKey,
          topic: exerciseBank.topic,
          questionType: exerciseBank.questionType,
          difficulty: exerciseBank.difficulty,
          prompt: exerciseBank.prompt,
          options: exerciseBank.options,
          answer: exerciseBank.answer,
          explanation: exerciseBank.explanation,
          createdAt: exerciseBank.createdAt,
        })
        .from(exerciseBank)
        .orderBy(asc(exerciseBank.createdAt))

      results.exerciseBank = bankExercises.map((ex: any) => ({
        ...ex,
        source: 'exercise_bank',
        options: ex.options ? JSON.parse(ex.options) : null,
      }))
    }

    // Fetch from teacher exercises if teacher is viewing
    if ((filter === 'all' || filter === 'teacher') && auth.session.role === 'teacher') {
      const teacherEx = await db
        .select({
          id: teacherExercises.id,
          teacherId: teacherExercises.teacherId,
          shapeKey: teacherExercises.shapeKey,
          title: teacherExercises.title,
          questionType: teacherExercises.questionType,
          prompt: teacherExercises.prompt,
          options: teacherExercises.options,
          answer: teacherExercises.answer,
          topic: teacherExercises.topic,
          createdAt: teacherExercises.createdAt,
        })
        .from(teacherExercises)
        .where(sql`${teacherExercises.teacherId} = ${auth.session.id}`)
        .orderBy(asc(teacherExercises.createdAt))

      results.teacherExercises = teacherEx.map((ex: any) => ({
        ...ex,
        source: 'teacher_exercises',
        options: ex.options ? JSON.parse(ex.options) : null,
        difficulty: 'medium', // teacher exercises don't have difficulty field
      }))
    }

    return NextResponse.json(results)
  } catch (error) {
    console.error('Failed to fetch exercises:', error)
    return NextResponse.json({ error: 'Không thể tải bài tập.' }, { status: 500 })
  }
}
