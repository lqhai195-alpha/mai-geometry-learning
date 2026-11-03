import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createClient } from '@libsql/client'
import legacyTaxonomy from '../data/legacy-question-taxonomy-2026-11-03.json'
import { teacherCategoryLabel } from '../src/modules/assessment/domain/teacherDocxTaxonomy'

const url = process.env.TURSO_URL?.trim()
const authToken = process.env.TURSO_AUTH_TOKEN?.trim()
if (!url) throw new Error('TURSO_URL is required')
if (url.startsWith('libsql://') && !authToken) throw new Error('TURSO_AUTH_TOKEN is required for remote Turso')

const production = process.argv.includes('--production')
const remote = url.startsWith('libsql://') || url.startsWith('https://')
if (production && !remote) throw new Error('--production requires a remote TURSO_URL; .env.local may point to a local file')
if (process.argv.includes('--apply') && remote && !production) {
  throw new Error('Remote updates require both --apply and --production')
}

type Classification = { level: string; category: string; form?: string }
const classifications = legacyTaxonomy as Record<string, Classification>
const apply = process.argv.includes('--apply')

async function main() {
  console.log(`Taxonomy target: ${remote ? 'remote Turso' : 'local database'}${production ? ' (production confirmed)' : ''}`)
  const client = createClient({ url: url!, authToken })
  try {
    const result = await client.execute(`
      select id, canonical_key, shape_key, source_kind, answer_spec
      from exercise_bank
      where status = 'published' and is_ai_generated = 0
        and source_kind in ('existing_curated_bank', 'teacher_source_visual')
      order by id
    `)
    const rows = result.rows
    const actualKeys = rows.map((row) => String(row.canonical_key)).sort()
    const expectedKeys = Object.keys(classifications).sort()
    if (JSON.stringify(actualKeys) !== JSON.stringify(expectedKeys)) {
      throw new Error('Published legacy canonical keys differ from the reviewed taxonomy manifest')
    }

    const updates = rows.map((row) => {
      const id = String(row.id)
      const classification = classifications[String(row.canonical_key)]!
      const answerSpec = JSON.parse(String(row.answer_spec ?? '{}')) as Record<string, unknown>
      return {
        id,
        oldAnswerSpec: row.answer_spec,
        answerSpec: JSON.stringify({
          ...answerSpec,
          teacherLevel: classification.level,
          teacherCategory: classification.category,
          teacherForm: classification.form ?? teacherCategoryLabel(String(row.shape_key), classification.category),
        }),
      }
    })
    console.log(`${updates.length} published legacy questions checked; ${updates.filter((row) => row.oldAnswerSpec !== row.answerSpec).length} need taxonomy update.`)
    if (!apply) return

    const backupDir = join(process.cwd(), '.local-data')
    mkdirSync(backupDir, { recursive: true })
    const backupPath = join(backupDir, `legacy-taxonomy-before-${Date.now()}.json`)
    writeFileSync(backupPath, JSON.stringify(rows.map((row) => ({
      id: row.id, canonicalKey: row.canonical_key, shapeKey: row.shape_key,
      sourceKind: row.source_kind, answerSpec: row.answer_spec,
    })), null, 2))
    console.log(`Backup saved: ${backupPath}`)

    const now = Math.floor(Date.now() / 1000)
    for (const row of updates) {
      if (row.oldAnswerSpec === row.answerSpec) continue
      await client.execute({
        sql: `update exercise_bank set answer_spec = ?, updated_at = ?
          where id = ? and status = 'published' and is_ai_generated = 0`,
        args: [row.answerSpec, now, row.id],
      })
    }
    const verified = await client.execute(`
      select canonical_key, shape_key, answer_spec from exercise_bank
      where status = 'published' and is_ai_generated = 0
        and source_kind in ('existing_curated_bank', 'teacher_source_visual')
    `)
    if (verified.rows.length !== updates.length || verified.rows.some((row) => {
      const classification = classifications[String(row.canonical_key)]
      const spec = JSON.parse(String(row.answer_spec ?? '{}')) as Record<string, unknown>
      return !classification || spec.teacherLevel !== classification.level
        || spec.teacherCategory !== classification.category
        || spec.teacherForm !== (classification.form ?? teacherCategoryLabel(String(row.shape_key), classification.category))
    })) throw new Error('Taxonomy verification failed')
    console.log(`Verified ${updates.length}/${updates.length} published legacy questions with Loai and Dang.`)
  } finally {
    client.close()
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1 })
