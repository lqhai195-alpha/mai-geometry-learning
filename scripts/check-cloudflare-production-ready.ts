import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { promisify } from 'node:util'
import { resolve } from 'node:path'
import { productionReadinessErrorsForWorker, type ProductionReleaseStatus } from './lib/production-readiness'

const execFileAsync = promisify(execFile)
const root = process.cwd()
const status = JSON.parse(await readFile(resolve(root, 'docs/production-release-status.json'), 'utf8')) as ProductionReleaseStatus
const config = JSON.parse(await readFile(resolve(root, 'wrangler.production.jsonc'), 'utf8')) as {
  vars?: Record<string, string>
}
const { stdout } = await execFileAsync('pnpm', [
  'exec', 'wrangler', 'secret', 'list', '--config', 'wrangler.production.jsonc',
], { cwd: root })
const secrets = JSON.parse(stdout) as Array<{ name: string }>
const errors = productionReadinessErrorsForWorker(
  config.vars ?? {},
  new Set(secrets.map((secret) => secret.name)),
  status,
)

if (errors.length > 0) {
  console.error('Chưa thể phát hành production:')
  errors.forEach((error, index) => console.error(`${index + 1}. ${error}`))
  process.exitCode = 1
} else {
  console.log('Production release gate: sẵn sàng. Cloudflare runtime secrets đã được xác minh theo tên.')
}
