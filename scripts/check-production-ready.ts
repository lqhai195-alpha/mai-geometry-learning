import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { productionReadinessErrors, type ProductionReleaseStatus } from './lib/production-readiness'

const statusPath = resolve(process.cwd(), 'docs/production-release-status.json')
const status = JSON.parse(await readFile(statusPath, 'utf8')) as ProductionReleaseStatus
const errors = productionReadinessErrors(process.env, status)

if (errors.length > 0) {
  console.error('Chưa thể phát hành production:')
  errors.forEach((error, index) => console.error(`${index + 1}. ${error}`))
  process.exitCode = 1
} else {
  console.log('Production release gate: sẵn sàng.')
}
