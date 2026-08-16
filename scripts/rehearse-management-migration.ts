import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createClient, type Client, type InValue } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import {
  backfillManagementV2,
  databaseConfigFromEnv,
  inspectLegacyManagement,
  verifyManagementV2,
} from './lib/management-migration'

const rootDirectory = process.cwd()
const localDataDirectory = resolve(rootDirectory, '.local-data')
const rehearsalId = new Date().toISOString().replace(/[:.]/g, '-')
const rehearsalDirectory = resolve(localDataDirectory, `management-rehearsal-${rehearsalId}`)
const baselineMigrationsDirectory = resolve(rehearsalDirectory, 'migrations-0015')
const databasePath = resolve(rehearsalDirectory, 'rehearsal.db')
const restorePath = resolve(rehearsalDirectory, 'restore.db')
const mappingPath = resolve(localDataDirectory, 'management-production-mapping.json')

const legacyTables = [
  'learning_users',
  'teacher_profiles',
  'student_profiles',
  'exercise_bank',
  'classrooms',
  'classroom_students',
  'assignments',
  'assessment_sessions',
  'student_submissions',
  'student_lesson_progress',
  'teacher_exercises',
  'admin_audit_events',
] as const

async function prepareBaselineMigrations() {
  await mkdir(resolve(baselineMigrationsDirectory, 'meta'), { recursive: true })
  const candidates = await readdir(resolve(rootDirectory, 'drizzle'))
  for (let index = 0; index <= 15; index += 1) {
    const prefix = index.toString().padStart(4, '0')
    const fileName = candidates.find((candidate) => candidate.startsWith(`${prefix}_`) && candidate.endsWith('.sql'))
    if (!fileName) throw new Error(`Missing migration ${prefix}`)
    await copyFile(resolve(rootDirectory, 'drizzle', fileName), resolve(baselineMigrationsDirectory, fileName))
  }

  const journal = JSON.parse(await readFile(resolve(rootDirectory, 'drizzle/meta/_journal.json'), 'utf8')) as {
    version: string
    dialect: string
    entries: Array<{ idx: number } & Record<string, unknown>>
  }
  journal.entries = journal.entries.filter((entry) => entry.idx <= 15)
  await writeFile(
    resolve(baselineMigrationsDirectory, 'meta/_journal.json'),
    `${JSON.stringify(journal, null, 2)}\n`,
    'utf8',
  )
}

async function tableColumns(client: Client, tableName: string): Promise<string[]> {
  const result = await client.execute(`PRAGMA table_info(${tableName})`)
  return result.rows.map((row) => String(row.name))
}

async function cloneLegacyTables(source: Client, target: Client) {
  const copied: Record<string, number> = {}
  const transaction = await target.transaction('write')
  try {
    for (const tableName of legacyTables) {
      const [sourceColumns, targetColumns] = await Promise.all([
        tableColumns(source, tableName),
        tableColumns(target, tableName),
      ])
      const targetColumnSet = new Set(targetColumns)
      const columns = sourceColumns.filter((column) => targetColumnSet.has(column))
      if (columns.length === 0) continue
      const sourceRows = (await source.execute(`SELECT ${columns.map((column) => `\`${column}\``).join(',')} FROM \`${tableName}\``)).rows
      const placeholders = columns.map(() => '?').join(',')
      const insertSql = `INSERT INTO \`${tableName}\` (${columns.map((column) => `\`${column}\``).join(',')}) VALUES (${placeholders})`
      for (const row of sourceRows) {
        await transaction.execute({
          sql: insertSql,
          args: columns.map((column) => row[column] as InValue),
        })
      }
      copied[tableName] = sourceRows.length
    }
    await transaction.commit()
    return copied
  } catch (error) {
    await transaction.rollback()
    throw error
  } finally {
    transaction.close()
  }
}

async function countRows(client: Client, tableNames: readonly string[]) {
  const counts: Record<string, number> = {}
  for (const tableName of tableNames) {
    const result = await client.execute(`SELECT COUNT(*) AS count FROM \`${tableName}\``)
    counts[tableName] = Number(result.rows[0]?.count ?? 0)
  }
  return counts
}

await mkdir(rehearsalDirectory, { recursive: true })
await prepareBaselineMigrations()

const source = createClient(databaseConfigFromEnv())
const target = createClient({ url: `file:${databasePath}` })
let sourceInspection: Awaited<ReturnType<typeof inspectLegacyManagement>>
let copied: Record<string, number>
try {
  sourceInspection = await inspectLegacyManagement(source)
  await migrate(drizzle(target), { migrationsFolder: baselineMigrationsDirectory })
  copied = await cloneLegacyTables(source, target)
  await migrate(drizzle(target), { migrationsFolder: resolve(rootDirectory, 'drizzle') })

  const mapping = JSON.parse(await readFile(mappingPath, 'utf8')) as unknown
  const firstBackfill = await backfillManagementV2(target, mapping)
  const countsAfterFirstBackfill = await countRows(target, [
    'academic_years',
    'classroom_teacher_assignments',
    'classroom_memberships',
    'learning_activity_events',
  ])
  const secondBackfill = await backfillManagementV2(target, mapping)
  const countsAfterSecondBackfill = await countRows(target, [
    'academic_years',
    'classroom_teacher_assignments',
    'classroom_memberships',
    'learning_activity_events',
  ])
  const idempotent = JSON.stringify(countsAfterFirstBackfill) === JSON.stringify(countsAfterSecondBackfill)
  const verification = await verifyManagementV2(target)
  target.close()

  await copyFile(databasePath, restorePath)
  const restored = createClient({ url: `file:${restorePath}` })
  const restoreVerification = await verifyManagementV2(restored)
  restored.close()

  const result = {
    generatedAt: new Date().toISOString(),
    rehearsalDirectory,
    sourceInspection,
    copied,
    firstBackfill,
    secondBackfill,
    countsAfterFirstBackfill,
    countsAfterSecondBackfill,
    idempotent,
    verification,
    restoreVerification,
    passed: idempotent && verification.passed && restoreVerification.passed,
  }
  await writeFile(resolve(rehearsalDirectory, 'result.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8')
  console.log(JSON.stringify(result, null, 2))
  if (!result.passed) process.exitCode = 1
} finally {
  source.close()
  if (!target.closed) target.close()
}
