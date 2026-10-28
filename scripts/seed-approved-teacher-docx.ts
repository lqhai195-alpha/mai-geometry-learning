import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { sql } from 'drizzle-orm'
import { exerciseBank } from '../src/db/schema'
import { questionToSeedRow } from '../src/modules/assessment/domain/canonicalQuestionBank'
import { TEACHER_DOCX_APPROVED_QUESTIONS } from '../src/modules/assessment/domain/teacherDocxApprovedBank'

const url = process.env.TURSO_URL?.trim()
const authToken = process.env.TURSO_AUTH_TOKEN?.trim()
if (!url) throw new Error('TURSO_URL is required')
if (url.startsWith('libsql://') && !authToken) throw new Error('TURSO_AUTH_TOKEN is required for remote Turso')

async function main() {
  for (const question of TEACHER_DOCX_APPROVED_QUESTIONS) {
    const asset = question.assetSpec
    if (!asset || typeof asset.src !== 'string') continue
    const bytes = readFileSync(join(process.cwd(), 'public', asset.src.replace(/^\//, '')))
    if (bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a'
      || createHash('sha256').update(bytes).digest('hex') !== asset.sha256) {
      throw new Error(`Invalid approved image: ${question.id}`)
    }
  }

  const client = createClient({ url: url!, authToken })
  const db = drizzle(client)
  try {
    const now = Math.floor(Date.now() / 1000)
    for (const question of TEACHER_DOCX_APPROVED_QUESTIONS) {
      const row = questionToSeedRow(question)
      await db.insert(exerciseBank).values(row).onConflictDoUpdate({
        target: exerciseBank.id,
        set: {
          shapeKey: sql`excluded.shape_key`, gradeLevel: sql`excluded.grade_level`, topic: sql`excluded.topic`,
          skillCode: sql`excluded.skill_code`, subtopicCode: sql`excluded.subtopic_code`,
          questionType: sql`excluded.question_type`, difficulty: sql`excluded.difficulty`,
          prompt: sql`excluded.prompt`, options: sql`excluded.options`, answer: sql`excluded.answer`,
          correctOptionId: sql`excluded.correct_option_id`, answerSpec: sql`excluded.answer_spec`,
          explanation: sql`excluded.explanation`, hint: sql`excluded.hint`, assetSpec: sql`excluded.asset_spec`,
          canonicalKey: sql`excluded.canonical_key`, variantFamilyId: sql`excluded.variant_family_id`,
          sourceKind: sql`excluded.source_kind`, sourceFile: sql`excluded.source_file`,
          sourceItemNo: sql`excluded.source_item_no`, status: sql`excluded.status`,
          isAiGenerated: sql`excluded.is_ai_generated`, updatedAt: now,
        },
      })
    }
    console.log(`Published ${TEACHER_DOCX_APPROVED_QUESTIONS.length} reviewed teacher DOCX questions.`)
  } finally {
    client.close()
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1 })
