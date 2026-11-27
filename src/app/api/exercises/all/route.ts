import { NextResponse } from 'next/server'
import { db, isDbConfigured } from '@/db/client'
import { exerciseBank, teacherExercises } from '@/db/schema'
import { requireLearningRole } from '@/lib/learningAuth'
import { and, asc, eq, inArray, isNotNull, ne, or, sql } from 'drizzle-orm'
import teacherDocxBank from '../../../../../data/teacher-docx-bank-2026-10-28.json'
import { TEACHER_DOCX_APPROVED_QUESTIONS } from '@/modules/assessment/domain/teacherDocxApprovedBank'
import { TEACHER_DOCX_REVIEWED_SOURCE } from '@/modules/assessment/domain/teacherDocxReviewedCorrections'
import { teacherSourceCategoryLabel } from '@/modules/assessment/domain/teacherDocxTaxonomy'

const manualReviewNotes: Record<string, string> = {
  'teacher-20261028-square_pyramid-001': 'Dòng phân loại gốc ghi nhầm chóp tam giác đều; câu hỏi và tên bộ đề đều là chóp tứ giác đều.',
  'teacher-20261028-square_pyramid-013': 'Dòng phân loại gốc ghi dạng diện tích xung quanh, nhưng câu hỏi nhận diện hình và nằm trong mục yếu tố cơ bản. Kho đề giữ nhãn theo dòng phân loại của câu.',
  'teacher-20261028-cube-005': 'Phương án A được chủ sở hữu cập nhật bằng ảnh hiệu đính; nội dung mới khác file Word trước đó.',
  'teacher-20261028-square_pyramid-014': 'Giữ nguyên ba hình lựa chọn A, B, C và đáp án C theo file Word gốc.',
}

const reviewedById = new Map(TEACHER_DOCX_REVIEWED_SOURCE.questions.map((question) => [question.id, question]))
const sourceById = new Map(teacherDocxBank.questions.map((question) => [question.id, question]))
const taxonomyCounts = new Map<string, { shapeKey: string; level: string; category: string; form: string; count: number }>()
const sourceFormById = new Map<string, string>()
for (const question of teacherDocxBank.questions) {
  const reviewed = reviewedById.get(question.id)
  const level = reviewed?.level ?? question.level
  const category = reviewed?.categoryCode ?? question.categoryCode
  const form = teacherSourceCategoryLabel(question.shapeKey, category, question.categoryRaw, question.id)
  sourceFormById.set(question.id, form)
  const key = `${question.shapeKey}:${level}:${form}`
  const facet = taxonomyCounts.get(key)
  if (facet) facet.count += 1
  else taxonomyCounts.set(key, { shapeKey: question.shapeKey, level, category, form, count: 1 })
}
const taxonomy = [...taxonomyCounts.values()]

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
  const archived = filter === 'archived'
  const page = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1)
  const pageSize = Math.min(100, Math.max(20, Number.parseInt(searchParams.get('pageSize') ?? '60', 10) || 60))
  const shape = searchParams.get('shape') ?? 'all'
  const difficulty = searchParams.get('difficulty') ?? 'all'
  const questionType = searchParams.get('questionType') ?? 'all'
  const practiceTopic = searchParams.get('practiceTopic') ?? 'all'
  const visualType = searchParams.get('visualType') ?? 'all'
  const sourceLevel = searchParams.get('sourceLevel') ?? 'all'
  const sourceCategory = searchParams.get('sourceCategory') ?? 'all'
  const sourceForm = searchParams.get('sourceForm') ?? 'all'
  const query = (searchParams.get('q') ?? '').trim().toLocaleLowerCase('vi').slice(0, 120)
  if (filter === 'docx') {
    const approved = new Map(TEACHER_DOCX_APPROVED_QUESTIONS.map((question) => [question.id, question]))
    const reviewStatus = searchParams.get('reviewStatus') ?? 'all'
    const sourceCategoryFor = (question: (typeof teacherDocxBank.questions)[number]) =>
      reviewedById.get(question.id)?.categoryCode ?? question.categoryCode
    const matches = teacherDocxBank.questions.filter((question) => {
      const latest = reviewedById.get(question.id)
      const published = approved.get(question.id)
      return (shape === 'all' || question.shapeKey === shape)
        && (sourceLevel === 'all' || (latest?.level ?? question.level) === sourceLevel)
        && (sourceCategory === 'all' || sourceCategoryFor(question) === sourceCategory)
        && (sourceForm === 'all' || sourceFormById.get(question.id) === sourceForm)
        && (reviewStatus === 'all' || (reviewStatus === 'published') === Boolean(published))
        && (!query || `${published?.prompt ?? question.prompt} ${latest?.classificationLine ?? question.classificationLine} ${latest?.sourceFile ?? question.sourceFile} ${question.sourceItemNo}`.toLocaleLowerCase('vi').includes(query))
    })
    const teacherDocx = matches.slice((page - 1) * pageSize, page * pageSize).map((question) => {
      const published = approved.get(question.id)
      const latest = reviewedById.get(question.id)
      const sourceMedia = latest?.sourceMedia ?? question.sourceMedia
      const effectiveCategory = sourceCategoryFor(question)
      return {
        id: question.id,
        shapeKey: question.shapeKey,
        topic: effectiveCategory === 'elements' ? 'recognition' : 'custom',
        source: 'teacher_docx',
        sourceFile: latest?.sourceFile ?? question.sourceFile,
        sourceItemNo: question.sourceItemNo,
        sourceLevel: latest?.level ?? question.level,
        sourceCategory: effectiveCategory,
        sourceForm: sourceFormById.get(question.id),
        sourceCategoryRaw: question.categoryRaw,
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
      taxonomy,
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
    if (filter === 'all' || filter === 'bank' || archived) {
      const bankConditions = [eq(exerciseBank.status, archived ? 'archived' : 'published'), eq(exerciseBank.isAiGenerated, 0)]
      if (shape !== 'all') bankConditions.push(eq(exerciseBank.shapeKey, shape))
      if (difficulty !== 'all') bankConditions.push(eq(exerciseBank.difficulty, difficulty))
      if (questionType !== 'all') bankConditions.push(eq(exerciseBank.questionType, questionType))
      if (practiceTopic !== 'all') bankConditions.push(sql`json_extract(${exerciseBank.answerSpec}, '$.practiceTopicCode') = ${practiceTopic}`)
      if (sourceLevel !== 'all') bankConditions.push(sql`json_extract(${exerciseBank.answerSpec}, '$.teacherLevel') = ${sourceLevel}`)
      if (sourceCategory !== 'all') bankConditions.push(sql`json_extract(${exerciseBank.answerSpec}, '$.teacherCategory') = ${sourceCategory}`)
      if (sourceForm !== 'all') {
        const matchingIds = [...sourceFormById].filter(([, form]) => form === sourceForm).map(([id]) => id)
        const legacyForm = sql`json_extract(${exerciseBank.answerSpec}, '$.teacherForm') = ${sourceForm}`
        bankConditions.push(matchingIds.length ? or(inArray(exerciseBank.id, matchingIds), legacyForm)! : legacyForm)
      }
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
          editorialRevision: exerciseBank.editorialRevision,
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
        sourceForm: answerSpec?.teacherForm ?? (ex.sourceKind === 'teacher_docx' ? sourceFormById.get(ex.id) : null),
        sourceCategoryRaw: ex.sourceKind === 'teacher_docx' ? sourceById.get(ex.id)?.categoryRaw ?? null : null,
        classificationLine: ex.sourceKind === 'teacher_docx'
          ? reviewedById.get(ex.id)?.classificationLine ?? sourceById.get(ex.id)?.classificationLine
          : null,
        manualReviewNote: ex.sourceKind === 'teacher_docx' ? manualReviewNotes[ex.id] ?? null : null,
        visualType: assetSpec?.visualType ?? (assetSpec ? 'photo' : 'text'),
      }
      })
      results.exerciseBankTotal = Number(totalRow?.count ?? 0)
      results.exerciseBank = normalizedBank
    }

    // Fetch from teacher exercises if teacher is viewing
    if ((filter === 'all' || filter === 'teacher' || archived) && auth.session.role === 'teacher') {
      const teacherEx = await db
        .select({
          id: teacherExercises.id,
          teacherId: teacherExercises.teacherId,
          shapeKey: teacherExercises.shapeKey,
          gradeLevel: teacherExercises.gradeLevel,
          difficulty: teacherExercises.difficulty,
          practiceTopicCode: teacherExercises.practiceTopicCode,
          title: teacherExercises.title,
          questionType: teacherExercises.questionType,
          prompt: teacherExercises.prompt,
          options: teacherExercises.options,
          answer: teacherExercises.answer,
          topic: teacherExercises.topic,
          explanation: teacherExercises.explanation,
          hint: teacherExercises.hint,
          status: teacherExercises.status,
          updatedAt: teacherExercises.updatedAt,
          createdAt: teacherExercises.createdAt,
        })
        .from(teacherExercises)
        .where(and(eq(teacherExercises.teacherId, auth.session.id), eq(teacherExercises.status, archived ? 'archived' : 'published')))
        .orderBy(asc(teacherExercises.createdAt))

      results.teacherExercises = teacherEx.map((ex: any) => ({
        ...ex,
        source: 'teacher_exercises',
        isAiGenerated: false,
        options: ex.options ? JSON.parse(ex.options) : null,
        difficulty: ex.difficulty,
      })).filter((exercise: any) => (
        (shape === 'all' || exercise.shapeKey === shape)
        && (difficulty === 'all' || difficulty === 'medium')
        && (questionType === 'all' || exercise.questionType === questionType)
        && practiceTopic === 'all'
        && sourceLevel === 'all'
        && sourceCategory === 'all'
        && sourceForm === 'all'
        && visualType === 'all'
        && (!query || `${exercise.prompt} ${exercise.title ?? ''}`.toLocaleLowerCase('vi').includes(query))
      ))
    }

    const legacyLevel = sql<string>`json_extract(${exerciseBank.answerSpec}, '$.teacherLevel')`
    const legacyCategory = sql<string>`json_extract(${exerciseBank.answerSpec}, '$.teacherCategory')`
    const legacyForm = sql<string>`json_extract(${exerciseBank.answerSpec}, '$.teacherForm')`
    const legacyFacets = filter === 'teacher' ? [] : await db.select({
      shapeKey: exerciseBank.shapeKey,
      level: legacyLevel,
      category: legacyCategory,
      form: legacyForm,
      count: sql<number>`count(*)`,
    }).from(exerciseBank).where(and(
      eq(exerciseBank.status, 'published'), eq(exerciseBank.isAiGenerated, 0),
      ne(exerciseBank.sourceKind, 'teacher_docx'),
      isNotNull(legacyLevel), isNotNull(legacyCategory), isNotNull(legacyForm),
    )).groupBy(exerciseBank.shapeKey, legacyLevel, legacyCategory, legacyForm)
    const allTaxonomy = new Map(taxonomy.map((facet) => [`${facet.shapeKey}:${facet.level}:${facet.form}`, { ...facet }]))
    for (const facet of legacyFacets) {
      const key = `${facet.shapeKey}:${facet.level}:${facet.form}`
      const existing = allTaxonomy.get(key)
      if (existing) existing.count += Number(facet.count)
      else allTaxonomy.set(key, { ...facet, count: Number(facet.count) })
    }
    return NextResponse.json({ ...results, taxonomy: [...allTaxonomy.values()], pagination: { page, pageSize, total: results.exerciseBankTotal ?? results.teacherExercises.length } })
  } catch (error) {
    console.error('Failed to fetch exercises:', error)
    return NextResponse.json({ error: 'Không thể tải bài tập.' }, { status: 500 })
  }
}
