import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { VBEE_AUDIO_CONFIG } from '../src/modules/learning/audio/vbeeAudioConfig'
import {
  RECTANGULAR_PRISM_FORMULA_NARRATIONS,
  RECTANGULAR_PRISM_FORMULA_NARRATION_REVISION,
} from '../src/modules/learning/presentation/rectangularPrismFormulaNarration'
import { getRectangularPrismNarration } from '../src/modules/learning/presentation/rectangularPrismNarration'

const VBEE_TTS_URL = 'https://api.vbee.vn/v1/tts'

function option(name: string): string | undefined {
  const prefix = `--${name}=`
  return process.argv.find((argument) => argument.startsWith(prefix))?.slice(prefix.length)
}

async function credentialsFromFile(filePath: string) {
  const parsed = JSON.parse(await readFile(filePath, 'utf8')) as { appId?: unknown; accessToken?: unknown }
  const appId = typeof parsed.appId === 'string' ? parsed.appId.trim() : ''
  const accessToken = typeof parsed.accessToken === 'string' ? parsed.accessToken.trim() : ''
  if (!appId || !accessToken) throw new Error('The temporary Vbee credentials file is missing appId or accessToken.')
  return { appId, accessToken }
}

const credentialsFile = option('credentials-file')
const credentials = credentialsFile
  ? await credentialsFromFile(credentialsFile)
  : {
      appId: process.env.VBEE_APP_ID?.trim() ?? '',
      accessToken: process.env.VBEE_ACCESS_TOKEN?.trim() ?? '',
    }
if (!credentials.appId || !credentials.accessToken) {
  throw new Error('Missing VBEE_APP_ID or VBEE_ACCESS_TOKEN. Use .env.local or --credentials-file=<temporary-json>.')
}

const root = path.join(process.cwd(), 'public', 'audio', 'rectangular_prism', `v${VBEE_AUDIO_CONFIG.revision}`)
const formulaRoot = path.join(process.cwd(), 'public', 'audio', 'rectangular_prism', `v${RECTANGULAR_PRISM_FORMULA_NARRATION_REVISION}`, 'formulas')
const formulasOnly = process.argv.includes('--formulas-only')
await mkdir(formulaRoot, { recursive: true })

async function synthesizeOnce(text: string): Promise<Uint8Array> {
  const response = await fetch(VBEE_TTS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${credentials.accessToken}`,
      'App-Id': credentials.appId,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text,
      voiceCode: VBEE_AUDIO_CONFIG.voiceCode,
      outputFormat: VBEE_AUDIO_CONFIG.outputFormat,
      bitrate: VBEE_AUDIO_CONFIG.bitrate,
      speed: VBEE_AUDIO_CONFIG.speed,
      mode: 'sync',
    }),
  })
  const contentType = response.headers.get('content-type') ?? ''
  if (!response.ok || contentType.includes('json')) {
    throw new Error(`Vbee rejected request (${response.status}): ${await response.text()}`)
  }
  const audio = new Uint8Array(await response.arrayBuffer())
  if (audio.byteLength < 256) throw new Error('Vbee returned an unexpectedly small audio file.')
  return audio
}

async function synthesize(text: string): Promise<Uint8Array> {
  let lastError: unknown
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      return await synthesizeOnce(text)
    } catch (error) {
      lastError = error
      if (attempt < 5) await new Promise((resolve) => setTimeout(resolve, attempt * 1_500))
    }
  }
  throw lastError
}

async function hasValidAudio(filePath: string): Promise<boolean> {
  if (process.argv.includes('--overwrite')) return false
  try {
    return (await stat(filePath)).size >= 256
  } catch {
    return false
  }
}

async function generateClip(output: string, speechText: string, label: string) {
  if (await hasValidAudio(output)) {
    console.log(`Kept ${label}`)
    return
  }
  await writeFile(output, await synthesize(speechText))
  console.log(`Generated ${label}`)
}

const entries = [
  ...(['A', 'B', 'C', 'D', 'A1', 'B1', 'C1', 'D1'] as const).map((id) => getRectangularPrismNarration(id, 'vertex')!),
  ...(['AB', 'BC', 'CD', 'DA', 'A1B1', 'B1C1', 'C1D1', 'D1A1', 'AA1', 'BB1', 'CC1', 'DD1'] as const).map((id) => getRectangularPrismNarration(id, 'edge')!),
  ...(['AC1', 'BD1', 'CA1', 'DB1'] as const).map((id) => getRectangularPrismNarration(id, 'edge')!),
  ...(['ABCD', 'A1B1C1D1', 'ABB1A1', 'BCC1B1', 'CDD1C1', 'DAA1D1'] as const).map((id) => getRectangularPrismNarration(id, 'face')!),
]

for (const entry of formulasOnly ? [] : entries) {
  const output = path.join(root, `${entry.type}-${entry.id.toLowerCase()}.mp3`)
  await generateClip(output, entry.speechText, path.basename(output))
}
for (const entry of RECTANGULAR_PRISM_FORMULA_NARRATIONS) {
  const output = path.join(formulaRoot, `${entry.id}.mp3`)
  await generateClip(output, entry.speechText, `formula ${entry.id}`)
}

const manifest = {
  provider: VBEE_AUDIO_CONFIG.provider,
  revision: VBEE_AUDIO_CONFIG.revision,
  voiceCode: VBEE_AUDIO_CONFIG.voiceCode,
  speed: VBEE_AUDIO_CONFIG.speed,
  bitrate: VBEE_AUDIO_CONFIG.bitrate,
  outputFormat: VBEE_AUDIO_CONFIG.outputFormat,
  clipCount: entries.length,
  generatedAt: new Date().toISOString(),
}
if (!formulasOnly) await writeFile(path.join(root, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
await writeFile(path.join(formulaRoot, 'manifest.json'), `${JSON.stringify({
  ...manifest,
  revision: RECTANGULAR_PRISM_FORMULA_NARRATION_REVISION,
  clipCount: RECTANGULAR_PRISM_FORMULA_NARRATIONS.length,
}, null, 2)}\n`)
console.log(`Generated ${entries.length + RECTANGULAR_PRISM_FORMULA_NARRATIONS.length} rectangular prism Vbee clips.`)
