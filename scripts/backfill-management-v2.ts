import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createClient } from '@libsql/client'
import { backfillManagementV2, databaseConfigFromEnv } from './lib/management-migration'

const mappingArgument = process.argv.find((argument) => argument.startsWith('--mapping='))
const writeConfirmed = process.argv.includes('--write')
if (!mappingArgument || !writeConfirmed) {
  throw new Error('Usage: pnpm management:backfill --mapping=/absolute/path/mapping.json --write')
}

const mappingPath = resolve(mappingArgument.slice('--mapping='.length))
const mapping = JSON.parse(await readFile(mappingPath, 'utf8')) as unknown
const client = createClient(databaseConfigFromEnv())
try {
  console.log(JSON.stringify(await backfillManagementV2(client, mapping), null, 2))
} finally {
  client.close()
}
