import { access, mkdtemp, readFile, rename, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawn } from 'node:child_process'
import { sanitizedProductionBuildEnv } from './lib/production-build-env'

type WranglerConfig = {
  vars?: Record<string, string>
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch {
    return false
  }
}

async function runBuild(env: NodeJS.ProcessEnv): Promise<void> {
  await new Promise<void>((resolvePromise, reject) => {
    const child = spawn(
      'pnpm',
      ['exec', 'opennextjs-cloudflare', 'build', '--config', 'wrangler.production.jsonc', '--dangerouslyUseUnsupportedNextVersion'],
      { cwd: process.cwd(), env, stdio: 'inherit' },
    )
    child.once('error', reject)
    child.once('exit', (code, signal) => {
      if (code === 0) resolvePromise()
      else reject(new Error(`Production build failed (${signal ?? `exit ${code ?? 'unknown'}`}).`))
    })
  })
}

const root = process.cwd()
const configPath = resolve(root, 'wrangler.production.jsonc')
const config = JSON.parse(await readFile(configPath, 'utf8')) as WranglerConfig
const buildEnv = sanitizedProductionBuildEnv(process.env, config.vars ?? {})
const localEnvPath = resolve(root, '.env.local')
const stagingDirectory = await mkdtemp(join(tmpdir(), 'mai-geometry-production-build-'))
const stagedEnvPath = join(stagingDirectory, '.env.local')
let stagedLocalEnv = false

try {
  if (await exists(localEnvPath)) {
    await rename(localEnvPath, stagedEnvPath)
    stagedLocalEnv = true
  }

  await rm(resolve(root, '.next'), { recursive: true, force: true })
  await rm(resolve(root, '.open-next'), { recursive: true, force: true })
  await runBuild(buildEnv)
} finally {
  if (stagedLocalEnv) await rename(stagedEnvPath, localEnvPath)
  await rm(stagingDirectory, { recursive: true, force: true })
}
