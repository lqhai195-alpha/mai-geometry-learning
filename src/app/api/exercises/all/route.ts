import { NextResponse } from 'next/server'
import { db, isDbConfigured } from '@/db/client'
import { exerciseBank, teacherExercises } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { and, asc, eq, sql } from 'drizzle-orm'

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
  const page = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1)
  const pageSize = Math.min(100, Math.max(20, Number.parseInt(searchParams.get('pageSize') ?? '60', 10) || 60))
  const shape = searchParams.get('shape') ?? 'all'
  const difficulty = searchParams.get('difficulty') ?? 'all'
  const questionType = searchParams.get('questionType') ?? 'all'
  const practiceTopic = searchParams.get('practiceTopic') ?? 'all'
  const visualType = searchParams.get('visualType') ?? 'all'
  const query = (searchParams.get('q') ?? '').trim().toLocaleLowerCase('vi').slice(0, 120)

  try {
    const results: any = {
      exerciseBank: [],
      teacherExercises: [],
    }

    // Fetch from exercise bank (system exercises)
    if (filter === 'all' || filter === 'bank') {
      const bankConditions = [eq(exerciseBank.status, 'published'), eq(exerciseBank.isAiGenerated, 0)]
      if (shape !== 'all') bankConditions.push(eq(exerciseBank.shapeKey, shape))
      if (difficulty !== 'all') bankConditions.push(eq(exerciseBank.difficulty, difficulty))
      if (questionType !== 'all') bankConditions.push(eq(exerciseBank.questionType, questionType))
      if (practiceTopic !== 'all') bankConditions.push(sql`json_extract(${exerciseBank.answerSpec}, '$.practiceTopicCode') = ${practiceTopic}`)
      if (visualType !== 'all') bankConditions.push(sql`json_extract(${exerciseBank.assetSpec}, '$.visualType') = ${visualType}`)
      if (query) bankConditions.push(sql`(lower(${exerciseBank.prompt}) like ${`%${query}%`} or lower(coalesce(${exerciseBank.explanation}, '')) like ${`%${query}%`} or lower(coalesce(${exerciseBank.subtopicCode}, '')) like ${`%${query}%`})`)
      const where = and(...bankConditions)
      const [totalRow] = await db.select({ count: sql<number>`count(*)` }).from(exerciseBank).where(where)
      const bankExercises = await db
        .select({
          id: exerciseBank.id,
          shapeKey: exerciseBank.shapeKey,
          gradeLevel: exerciseBank.gradeLevel,
          topic: exerciseBank.topic,
          skillCode: exerciseBank.skillCode,
          subtopicCode: exerciseBank.subtopicCode,
          questionType: exerciseBank.questionType,
          difficulty: exerciseBank.difficulty,
          prompt: exerciseBank.prompt,
          options: exerciseBank.options,
          answer: exerciseBank.answer,
          explanation: exerciseBank.explanation,
          hint: exerciseBank.hint,
          answerSpec: exerciseBank.answerSpec,
          assetSpec: exerciseBank.assetSpec,
          canonicalKey: exerciseBank.canonicalKey,
          sourceKind: exerciseBank.sourceKind,
          sourceFile: exerciseBank.sourceFile,
          sourcePage: exerciseBank.sourcePage,
          sourceItemNo: exerciseBank.sourceItemNo,
          status: exerciseBank.status,
          isAiGenerated: exerciseBank.isAiGenerated,
          createdAt: exerciseBank.createdAt,
        })
        .from(exerciseBank)
        .where(where)
        .orderBy(asc(exerciseBank.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize)

      const normalizedBank = bankExercises.map((ex: any) => {
        const answerSpec = ex.answerSpec ? JSON.parse(ex.answerSpec) : null
        const assetSpec = ex.assetSpec ? JSON.parse(ex.assetSpec) : null
        return {
        ...ex,
        source: 'exercise_bank',
        isAiGenerated: ex.isAiGenerated === 1,
        options: ex.options ? JSON.parse(ex.options) : null,
        answerSpec,
        assetSpec,
        practiceTopicCode: answerSpec?.practiceTopicCode ?? null,
        cognitiveLevel: answerSpec?.cognitiveLevel ?? null,
        visualType: assetSpec?.visualType ?? (assetSpec ? 'photo' : 'text'),
      }
      })
      results.exerciseBankTotal = Number(totalRow?.count ?? 0)
      results.exerciseBank = normalizedBank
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
        isAiGenerated: false,
        options: ex.options ? JSON.parse(ex.options) : null,
        difficulty: 'medium', // teacher exercises don't have difficulty field
      })).filter((exercise: any) => (
        (shape === 'all' || exercise.shapeKey === shape)
        && (difficulty === 'all' || difficulty === 'medium')
        && (questionType === 'all' || exercise.questionType === questionType)
        && practiceTopic === 'all'
        && visualType === 'all'
        && (!query || `${exercise.prompt} ${exercise.title ?? ''}`.toLocaleLowerCase('vi').includes(query))
      ))
    }

    return NextResponse.json({ ...results, pagination: { page, pageSize, total: results.exerciseBankTotal ?? results.teacherExercises.length } })
  } catch (error) {
    console.error('Failed to fetch exercises:', error)
    return NextResponse.json({ error: 'Không thể tải bài tập.' }, { status: 500 })
  }
}
