import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { eq, inArray, sql } from 'drizzle-orm'
import { exerciseBank } from '../src/db/schema'
import {
  ALL_CANONICAL_QUESTIONS,
  CANONICAL_QUESTION_BANKS,
  questionToSeedRow,
} from '../src/modules/assessment/domain/canonicalQuestionBank'
import { TEACHER_DOCX_APPROVED_QUESTIONS } from '../src/modules/assessment/domain/teacherDocxApprovedBank'
import { QUESTION_BANK_1800_BLUEPRINT } from '../src/modules/assessment/domain/expandedQuestionBank'
import type { QuestionDifficulty, QuestionVisualType } from '../src/modules/assessment/domain/question'

const url = process.env.TURSO_URL?.trim()
const authToken = process.env.TURSO_AUTH_TOKEN?.trim()

if (!url) throw new Error('TURSO_URL is required in .env.local')
if (url.startsWith('libsql://') && !authToken) throw new Error('TURSO_AUTH_TOKEN is required for remote Turso')

const DIFFICULTIES: QuestionDifficulty[] = ['easy', 'medium', 'hard']
const VISUAL_TYPES: QuestionVisualType[] = ['text', 'svg', 'photo', 'mixed']

function firstVietnameseNumber(value: string) {
  const match = value.match(/-?[\d.]+(?:,\d+)?/)
  return match ? Number(match[0].replaceAll('.', '').replace(',', '.')) : Number.NaN
}

function validateCatalog() {
  const errors: string[] = []
  for (const [shapeKey, questions] of Object.entries(CANONICAL_QUESTION_BANKS)) {
    if (questions.length !== 200) errors.push(`${shapeKey}: expected 200 questions, received ${questions.length}`)
    for (const difficulty of DIFFICULTIES) {
      const expected = difficulty === 'hard' ? 40 : 80
      if (questions.filter((question) => question.difficulty === difficulty).length !== expected) {
        errors.push(`${shapeKey}: expected ${expected} ${difficulty} questions`)
      }
      if (questions.filter((question) => question.difficulty === difficulty && question.type === 'choice_blank').length !== QUESTION_BANK_1800_BLUEPRINT.blankTargets[difficulty]) {
        errors.push(`${shapeKey}: wrong ${difficulty} choice_blank count`)
      }
      for (const visualType of VISUAL_TYPES) {
        const expectedVisuals = QUESTION_BANK_1800_BLUEPRINT.visualTargets[difficulty][visualType]
        if (questions.filter((question) => question.difficulty === difficulty && question.visualType === visualType).length !== expectedVisuals) {
          errors.push(`${shapeKey}: expected ${expectedVisuals} ${difficulty}/${visualType} questions`)
        }
      }
    }

    for (const [practiceTopicCode, target] of Object.entries(QUESTION_BANK_1800_BLUEPRINT.competencyTargets)) {
      for (const difficulty of DIFFICULTIES) {
        const count = questions.filter((question) => question.practiceTopicCode === practiceTopicCode && question.difficulty === difficulty).length
        if (count !== target[difficulty]) errors.push(`${shapeKey}: ${practiceTopicCode}/${difficulty} expected ${target[difficulty]}, received ${count}`)
      }
    }

    const ids = new Set<string>()
    const prompts = new Set<string>()
    const families = new Map<string, number>()
    const photoAssets = new Set<string>()
    const svgScenes = new Set<string>()
    for (const question of questions) {
      if (ids.has(question.id)) errors.push(`${shapeKey}: duplicate id ${question.id}`)
      ids.add(question.id)
      if (prompts.has(question.prompt)) errors.push(`${shapeKey}: duplicate prompt ${question.prompt}`)
      prompts.add(question.prompt)
      families.set(question.variantFamilyId, (families.get(question.variantFamilyId) ?? 0) + 1)
      if (!['choice', 'choice_blank'].includes(question.type)) errors.push(`${question.id}: unsupported type ${question.type}`)
      const options = Array.isArray(question.options) ? question.options.filter((value) => typeof value === 'string') : []
      if (options.length !== 4 || new Set(options).size !== 4) errors.push(`${question.id}: requires four unique options`)
      if (!options.includes(question.answer)) errors.push(`${question.id}: answer is not in options`)
      if (!question.explanation?.trim()) errors.push(`${question.id}: missing explanation`)
      if (!question.difficulty || !question.skillCode || !question.subtopicCode || !question.practiceTopicCode) errors.push(`${question.id}: missing taxonomy`)
      if (question.type === 'choice_blank' && (question.prompt.match(/\[\[blank\]\]/g)?.length ?? 0) !== 1) errors.push(`${question.id}: choice_blank requires exactly one blank token`)
      if (question.type === 'choice' && question.prompt.includes('[[blank]]')) errors.push(`${question.id}: choice contains a blank token`)
      if (!question.answerSpec || typeof question.answerSpec.optionDiagnostics !== 'object') errors.push(`${question.id}: missing misconception diagnostics`)
      const verification = question.answerSpec?.verification as { expectedNumber?: unknown; tolerance?: unknown } | undefined
      if (typeof verification?.expectedNumber === 'number') {
        const actual = firstVietnameseNumber(question.answer)
        const tolerance = typeof verification.tolerance === 'number' ? verification.tolerance : 0.01
        if (!Number.isFinite(actual) || Math.abs(actual - verification.expectedNumber) > tolerance) errors.push(`${question.id}: deterministic answer verification failed`)
      }
      if (/[\u0000-\u001f]/.test(`${question.prompt}${question.answer}${question.explanation ?? ''}${question.options?.join('') ?? ''}`)) errors.push(`${question.id}: contains a control character`)
      if (question.visualType === 'photo' && typeof question.assetSpec?.src === 'string') photoAssets.add(question.assetSpec.src)
      if (question.visualType === 'mixed' && Array.isArray(question.assetSpec?.items)) {
        for (const item of question.assetSpec.items as Array<Record<string, unknown>>) if (typeof item.src === 'string') photoAssets.add(item.src)
      }
      if (question.visualType === 'svg') svgScenes.add(String(question.assetSpec?.scene ?? question.assetSpec?.src ?? question.assetSpec?.kind))
      if (typeof question.assetSpec?.src === 'string') {
        const assetPath = join(process.cwd(), 'public', question.assetSpec.src.replace(/^\//, ''))
        if (!existsSync(assetPath)) errors.push(`${question.id}: missing asset ${question.assetSpec.src}`)
      }
    }
    if (families.size < 140) errors.push(`${shapeKey}: expected at least 140 variant families`)
    if ([...families.values()].some((count) => count > 3)) errors.push(`${shapeKey}: a variant family contains more than 3 questions`)
    if (photoAssets.size < 24) errors.push(`${shapeKey}: expected at least 24 distinct real-object assets`)
    if (svgScenes.size < 30) errors.push(`${shapeKey}: expected at least 30 distinct SVG scenes`)
  }
  if (ALL_CANONICAL_QUESTIONS.length !== 1800) errors.push(`Expected 1800 total questions, received ${ALL_CANONICAL_QUESTIONS.length}`)
  if (errors.length > 0) throw new Error(`Question bank validation failed:\n${errors.join('\n')}`)
}

async function main() {
  validateCatalog()
  const client = createClient({ url: url!, authToken })
  const db = drizzle(client)
  try {
    const now = Math.floor(Date.now() / 1000)
    const rows = [...ALL_CANONICAL_QUESTIONS, ...TEACHER_DOCX_APPROVED_QUESTIONS].map(questionToSeedRow)
    // Keep flagged AI rows archived so a later seed cannot republish them.
    const seedRows = rows.map((row) => row.isAiGenerated ? { ...row, status: 'archived' as const } : row)
    const chunkSize = 25
    for (let index = 0; index < seedRows.length; index += chunkSize) {
      await db.insert(exerciseBank).values(seedRows.slice(index, index + chunkSize)).onConflictDoUpdate({
        // canonicalKey is the catalog identity. Keeping the existing row ID when
        // upgrading the legacy bank preserves references from completed sessions.
        target: exerciseBank.canonicalKey,
        setWhere: eq(exerciseBank.editorialRevision, 0),
        set: {
          shapeKey: sql`excluded.shape_key`, gradeLevel: sql`excluded.grade_level`, topic: sql`excluded.topic`,
          skillCode: sql`excluded.skill_code`, subtopicCode: sql`excluded.subtopic_code`, questionType: sql`excluded.question_type`,
          difficulty: sql`excluded.difficulty`, prompt: sql`excluded.prompt`, options: sql`excluded.options`, answer: sql`excluded.answer`,
          correctOptionId: sql`excluded.correct_option_id`, answerSpec: sql`excluded.answer_spec`, explanation: sql`excluded.explanation`,
          hint: sql`excluded.hint`, assetSpec: sql`excluded.asset_spec`,
          variantFamilyId: sql`excluded.variant_family_id`, sourceKind: sql`excluded.source_kind`, sourceFile: sql`excluded.source_file`,
          sourcePage: sql`excluded.source_page`, sourceItemNo: sql`excluded.source_item_no`, status: sql`excluded.status`,
          isAiGenerated: sql`excluded.is_ai_generated`, updatedAt: now,
        },
      })
    }
    // Archive removed rows only after every current row has been upserted. A
    // mid-seed network failure therefore leaves the previous catalog usable.
    const catalogKeys = new Set(rows.map((row) => row.canonicalKey))
    const publishedRows = await db.select({ id: exerciseBank.id, canonicalKey: exerciseBank.canonicalKey, editorialRevision: exerciseBank.editorialRevision, sourceKind: exerciseBank.sourceKind }).from(exerciseBank)
      .where(eq(exerciseBank.status, 'published'))
    const removedIds = publishedRows
      .filter((row) => row.editorialRevision === 0 && row.sourceKind !== 'admin_authored'
        && (!row.canonicalKey || !catalogKeys.has(row.canonicalKey)))
      .map((row) => row.id)
    for (let index = 0; index < removedIds.length; index += 100) {
      await db.update(exerciseBank).set({ status: 'archived', updatedAt: now })
        .where(inArray(exerciseBank.id, removedIds.slice(index, index + 100)))
    }
    console.log(`Question bank published safely: ${rows.filter((row) => row.isAiGenerated === 0).length} active questions; ${rows.filter((row) => row.isAiGenerated === 1).length} AI rows archived; ${removedIds.length} removed rows archived.`)
  } finally {
    client.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
