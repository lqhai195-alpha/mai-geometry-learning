import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import {
  CUBE_NARRATIONS,
  CUBE_NARRATION_REVISION,
} from '../src/modules/learning/presentation/cubeNarration'

function run(command: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit' })
    child.once('error', reject)
    child.once('exit', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`${command} exited with code ${code ?? 'unknown'}`))
    })
  })
}

const projectRoot = process.cwd()
const outputDirectory = path.join(projectRoot, 'public', 'audio', 'cube', `v${CUBE_NARRATION_REVISION}`)
const temporaryDirectory = await mkdtemp(path.join(tmpdir(), 'mai-cube-narration-'))

try {
  await mkdir(outputDirectory, { recursive: true })
  for (const entry of CUBE_NARRATIONS) {
    const baseName = `${entry.type}-${entry.id.toLowerCase()}`
    const aiffPath = path.join(temporaryDirectory, `${baseName}.aiff`)
    const mp3Path = path.join(outputDirectory, `${baseName}.mp3`)
    await run('say', ['-v', 'Linh', '-r', '178', '-o', aiffPath, entry.speechText])
    await run('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-i', aiffPath,
      '-ac', '1', '-ar', '24000', '-b:a', '64k',
      mp3Path,
    ])
  }
  console.log(`Generated ${CUBE_NARRATIONS.length} reviewed-script draft clips in ${outputDirectory}`)
} finally {
  await rm(temporaryDirectory, { recursive: true, force: true })
}
