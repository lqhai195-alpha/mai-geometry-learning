import { NextResponse } from 'next/server'
import { db, isDbConfigured } from '@/db/client'
import { exerciseBank, teacherExercises } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { and, asc, eq, sql } from 'drizzle-orm'
import teacherDocxBank from '../../../../../data/teacher-docx-bank-2026-10-28.json'
import { TEACHER_DOCX_APPROVED_QUESTIONS } from '@/modules/assessment/domain/teacherDocxApprovedBank'
import { TEACHER_DOCX_REVIEWED_SOURCE } from '@/modules/assessment/domain/teacherDocxReviewedCorrections'

const manualReviewNotes: Record<string, string> = {
  'teacher-20261028-cube-005': 'Cả bốn khẳng định đều đúng với cách gán đỉnh ABCD.MNPQ; câu hỏi yêu cầu chọn mệnh đề sai nên chưa có đáp án duy nhất.',
  'teacher-20261028-square_pyramid-014': 'Bản Word đã kiểm tra chỉ có ba hình lựa chọn; cần bổ sung hình thứ tư và xác nhận lại đáp án.',
}

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const auth = await requireLearningRole()
  if (!auth.ok) return NextResponse.json({ error: 'Chỉ Teacher/Admin mới xem được kho bài tập.' }, { status: auth.status })
  
  // Only allow teacher and admin roles
  if (auth.session.role !== 'teacher' && auth.session.role !== 'admin') {
    return NextResponse.json({ error: 'Chỉ Teacher/Admin mới xem được kho bài tập.' }, { status: 403 })
  }

  const searchParams = new URL(request.url).searchParams
  const filter = searchParams.get('filter') || 'all'
  const page = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1)
  const pageSize = Math.min(100, Math.max(20, Number.parseInt(searchParams.get('pageSize') ?? '60', 10) || 60))
  const shape = searchParams.get('shape') ?? 'all'
  const difficulty = searchParams.get('difficulty') ?? 'all'
  const questionType = searchParams.get('questionType') ?? 'all'
  const practiceTopic = searchParams.get('practiceTopic') ?? 'all'
  const visualType = searchParams.get('visualType') ?? 'all'
  const query = (searchParams.get('q') ?? '').trim().toLocaleLowerCase('vi').slice(0, 120)
  if (filter === 'docx') {
    const approved = new Map(TEACHER_DOCX_APPROVED_QUESTIONS.map((question) => [question.id, question]))
    const reviewed = new Map(TEACHER_DOCX_REVIEWED_SOURCE.questions.map((question) => [question.id, question]))
    const level = searchParams.get('sourceLevel') ?? 'all'
    const category = searchParams.get('sourceCategory') ?? 'all'
    const reviewStatus = searchParams.get('reviewStatus') ?? 'all'
    const sourceCategory = (question: (typeof teacherDocxBank.questions)[number]) =>
      approved.get(question.id)?.answerSpec?.teacherCategory ?? reviewed.get(question.id)?.categoryCode ?? question.categoryCode
    const matches = teacherDocxBank.questions.filter((question) => {
      const latest = reviewed.get(question.id)
      const published = approved.get(question.id)
      return (shape === 'all' || question.shapeKey === shape)
        && (level === 'all' || (latest?.level ?? question.level) === level)
        && (category === 'all' || sourceCategory(question) === category)
        && (reviewStatus === 'all' || (reviewStatus === 'published') === Boolean(published))
        && (!query || `${published?.prompt ?? question.prompt} ${latest?.classificationLine ?? question.classificationLine} ${latest?.sourceFile ?? question.sourceFile} ${question.sourceItemNo}`.toLocaleLowerCase('vi').includes(query))
    })
    const teacherDocx = matches.slice((page - 1) * pageSize, page * pageSize).map((question) => {
      const published = approved.get(question.id)
      const latest = reviewed.get(question.id)
      const sourceMedia = latest?.sourceMedia ?? question.sourceMedia
      const effectiveCategory = sourceCategory(question)
      return {
        id: question.id,
        shapeKey: question.shapeKey,
        topic: effectiveCategory === 'elements' ? 'recognition' : 'custom',
        source: 'teacher_docx',
        sourceFile: latest?.sourceFile ?? question.sourceFile,
        sourceItemNo: question.sourceItemNo,
        sourceLevel: latest?.level ?? question.level,
        sourceCategory: effectiveCategory,
        classificationLine: latest?.classificationLine ?? question.classificationLine,
        reviewIssues: latest ? [] : question.reviewIssues,
        manualReviewNote: manualReviewNotes[question.id] ?? null,
        sourceMediaCount: sourceMedia.length,
        sourceMedia: sourceMedia.map((media, index) => ({
          mimeType: media.mimeType,
          url: ['image/png', 'image/jpeg'].includes(media.mimeType)
            ? `/api/exercises/docx-media/${encodeURIComponent(question.id)}/${index}`
            : null,
        })),
        questionType: 'choice',
        prompt: published?.prompt ?? question.prompt,
        options: published?.options ?? ['A', 'B', 'C', 'D'].map((letter) => question.options[letter as keyof typeof question.options] || `[${letter}: cần đối chiếu file Word]`),
        answer: published?.answer ?? (question.answerLetter ? `${question.answerLetter}. ${question.options[question.answerLetter as keyof typeof question.options] || 'Cần đối chiếu file Word'}` : 'Cần đối chiếu file Word'),
        explanation: published?.explanation ?? question.explanationRaw,
        assetSpec: published?.assetSpec ?? null,
        visualType: published?.visualType ?? (sourceMedia.length ? 'photo' : 'text'),
        status: published ? 'published' : 'needs_review',
      }
    })
    return NextResponse.json({
      exerciseBank: [], teacherExercises: [], teacherDocx,
      reviewSummary: { total: teacherDocxBank.questions.length, published: approved.size, needsReview: teacherDocxBank.questions.length - approved.size },
      pagination: { page, pageSize, total: matches.length },
    })
  }
  if (!isDbConfigured()) return NextResponse.json({ error: 'Database chưa cấu hình.' }, { status: 503 })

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
        sourceLevel: answerSpec?.teacherLevel ?? null,
        sourceCategory: answerSpec?.teacherCategory ?? null,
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
