import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { VBEE_AUDIO_CONFIG, type VbeeNarrationTarget } from '../../src/modules/learning/audio/vbeeAudioConfig'

const VBEE_TTS_URL = 'https://api.vbee.vn/v1/tts'

interface NarrationClip {
  id: string
  type: VbeeNarrationTarget
  speechText: string
}

interface FormulaClip {
  id: string
  speechText: string
}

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

async function resolveCredentials() {
  const credentialsFile = option('credentials-file')
  if (credentialsFile) return credentialsFromFile(credentialsFile)
  const appId = process.env.VBEE_APP_ID?.trim() ?? ''
  const accessToken = process.env.VBEE_ACCESS_TOKEN?.trim() ?? ''
  if (!appId || !accessToken) {
    throw new Error('Missing VBEE_APP_ID or VBEE_ACCESS_TOKEN. Use .env.local or --credentials-file=<temporary-json>.')
  }
  return { appId, accessToken }
}

function assertLockedConfig() {
  const requestedVoice = process.env.VBEE_VOICE_CODE?.trim()
  if (requestedVoice && requestedVoice !== VBEE_AUDIO_CONFIG.voiceCode) {
    throw new Error(`Project audio is locked to ${VBEE_AUDIO_CONFIG.voiceCode}; refusing voice ${requestedVoice}.`)
  }
  const requestedSpeed = Number(process.env.VBEE_TTS_SPEED ?? VBEE_AUDIO_CONFIG.speed)
  if (!Number.isFinite(requestedSpeed) || requestedSpeed !== VBEE_AUDIO_CONFIG.speed) {
    throw new Error(`Project audio is locked to speed ${VBEE_AUDIO_CONFIG.speed}; refusing speed ${process.env.VBEE_TTS_SPEED}.`)
  }
}

export async function generateVbeeLessonAudio(input: {
  lessonKey: string
  narrationRevision: number
  formulaRevision: number
  narrations: readonly NarrationClip[]
  formulas: readonly FormulaClip[]
}) {
  assertLockedConfig()
  const credentials = await resolveCredentials()
  const root = path.join(process.cwd(), 'public', 'audio', input.lessonKey, `v${input.narrationRevision}`)
  const formulaRoot = path.join(process.cwd(), 'public', 'audio', input.lessonKey, `v${input.formulaRevision}`, 'formulas')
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

  async function generateClip(output: string, speechText: string, label: string) {
    if (!process.argv.includes('--overwrite')) {
      try {
        if ((await stat(output)).size >= 256) {
          console.log(`Kept ${label}`)
          return
        }
      } catch {}
    }
    await writeFile(output, await synthesize(speechText))
    console.log(`Generated ${label}`)
  }

  for (const entry of formulasOnly ? [] : input.narrations) {
    const output = path.join(root, `${entry.type}-${entry.id.toLowerCase()}.mp3`)
    await generateClip(output, entry.speechText, path.basename(output))
  }
  for (const entry of input.formulas) {
    const output = path.join(formulaRoot, `${entry.id}.mp3`)
    await generateClip(output, entry.speechText, `formula ${entry.id}`)
  }

  const manifest = {
    provider: VBEE_AUDIO_CONFIG.provider,
    revision: input.narrationRevision,
    voiceCode: VBEE_AUDIO_CONFIG.voiceCode,
    speed: VBEE_AUDIO_CONFIG.speed,
    bitrate: VBEE_AUDIO_CONFIG.bitrate,
    outputFormat: VBEE_AUDIO_CONFIG.outputFormat,
    clipCount: input.narrations.length,
    generatedAt: new Date().toISOString(),
  }
  if (!formulasOnly) await writeFile(path.join(root, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
  await writeFile(path.join(formulaRoot, 'manifest.json'), `${JSON.stringify({
    ...manifest,
    revision: input.formulaRevision,
    clipCount: input.formulas.length,
  }, null, 2)}\n`)
  console.log(`Processed ${input.formulas.length + (formulasOnly ? 0 : input.narrations.length)} ${input.lessonKey} Vbee clips.`)
}
