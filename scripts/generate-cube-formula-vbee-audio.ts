import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import {
  CUBE_FORMULA_NARRATIONS,
  CUBE_FORMULA_NARRATION_REVISION,
} from '../src/modules/learning/presentation/cubeFormulaNarration'
import { VBEE_AUDIO_CONFIG } from '../src/modules/learning/audio/vbeeAudioConfig'

const VBEE_TTS_URL = 'https://api.vbee.vn/v1/tts'
const VBEE_LEGACY_TTS_URL = 'https://vbee.vn/api/v1/tts'

function requireValue(name: 'VBEE_APP_ID' | 'VBEE_ACCESS_TOKEN'): string {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`Missing ${name}.`)
  return value
}

const appId = requireValue('VBEE_APP_ID')
const accessToken = process.env.VBEE_ACCESS_TOKEN?.trim()
const legacyToken = process.env.VBEE_TOKEN?.trim()
const callbackUrl = process.env.VBEE_CALLBACK_URL?.trim()
if (!accessToken && (!legacyToken || !callbackUrl)) {
  throw new Error('Missing VBEE_ACCESS_TOKEN or the legacy VBEE_TOKEN and VBEE_CALLBACK_URL pair.')
}
const requestedVoice = process.env.VBEE_VOICE_CODE?.trim()
if (requestedVoice && requestedVoice !== VBEE_AUDIO_CONFIG.voiceCode) {
  throw new Error(`Project audio is locked to ${VBEE_AUDIO_CONFIG.voiceCode}; refusing voice ${requestedVoice}.`)
}
const voiceCode = VBEE_AUDIO_CONFIG.voiceCode
const requestedSpeed = Number(process.env.VBEE_TTS_SPEED ?? VBEE_AUDIO_CONFIG.speed)
if (!Number.isFinite(requestedSpeed) || requestedSpeed !== VBEE_AUDIO_CONFIG.speed) {
  throw new Error(`Project audio is locked to speed ${VBEE_AUDIO_CONFIG.speed}; refusing speed ${process.env.VBEE_TTS_SPEED}.`)
}
const speed = VBEE_AUDIO_CONFIG.speed
const outputDirectory = path.join(process.cwd(), 'public', 'audio', 'cube', `v${CUBE_FORMULA_NARRATION_REVISION}`, 'formulas')

await mkdir(outputDirectory, { recursive: true })

async function synthesizeSync(text: string): Promise<Uint8Array> {
  const response = await fetch(VBEE_TTS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'App-Id': appId,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ text, voiceCode, outputFormat: VBEE_AUDIO_CONFIG.outputFormat, bitrate: VBEE_AUDIO_CONFIG.bitrate, speed, mode: 'sync' }),
  })
  const contentType = response.headers.get('content-type') ?? ''
  if (!response.ok || contentType.includes('json')) {
    throw new Error(`Vbee sync API rejected the request (${response.status}): ${await response.text()}`)
  }
  return new Uint8Array(await response.arrayBuffer())
}

async function legacyApi(url: string, init?: RequestInit): Promise<Record<string, any>> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${legacyToken}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  })
  const body = await response.json().catch(() => ({})) as Record<string, any>
  if (!response.ok || body.status === 0) {
    throw new Error(`Vbee legacy API rejected the request (${response.status}): ${JSON.stringify(body)}`)
  }
  return body
}

async function synthesizeLegacy(text: string): Promise<Uint8Array> {
  const created = await legacyApi(VBEE_LEGACY_TTS_URL, {
    method: 'POST',
    body: JSON.stringify({
      app_id: appId,
      response_type: 'indirect',
      callback_url: callbackUrl,
      input_text: text,
      voice_code: voiceCode,
      audio_type: 'mp3',
      speed_rate: speed,
    }),
  })
  const requestId = created.result?.request_id as string | undefined
  if (!requestId) throw new Error('Vbee did not return a request id.')

  for (let attempt = 0; attempt < 80; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 1200))
    const status = await legacyApi(`${VBEE_LEGACY_TTS_URL}/${requestId}`)
    if (status.result?.status === 'FAILED') throw new Error(`Vbee synthesis failed: ${JSON.stringify(status)}`)
    if (status.result?.status !== 'SUCCESS' || !status.result.audio_link) continue
    const audio = await fetch(status.result.audio_link as string)
    if (!audio.ok) throw new Error(`Vbee audio download failed (${audio.status}).`)
    return new Uint8Array(await audio.arrayBuffer())
  }
  throw new Error('Vbee synthesis timed out.')
}

for (const entry of CUBE_FORMULA_NARRATIONS) {
  const audio = accessToken
    ? await synthesizeSync(entry.speechText)
    : await synthesizeLegacy(entry.speechText)
  if (audio.byteLength < 256) throw new Error(`Vbee returned invalid audio for ${entry.id}.`)
  await writeFile(path.join(outputDirectory, `${entry.id}.mp3`), audio)
  console.log(`Generated formula ${entry.id}`)
}

let existingManifest: Record<string, unknown> = {}
const manifestPath = path.join(outputDirectory, 'manifest.json')
try {
  existingManifest = JSON.parse(await readFile(manifestPath, 'utf8')) as Record<string, unknown>
} catch {}

await writeFile(manifestPath, `${JSON.stringify({
  ...existingManifest,
  provider: 'Vbee',
  revision: CUBE_FORMULA_NARRATION_REVISION,
  voiceCode,
  speed,
  clipCount: CUBE_FORMULA_NARRATIONS.length,
  bitrate: VBEE_AUDIO_CONFIG.bitrate,
  outputFormat: VBEE_AUDIO_CONFIG.outputFormat,
  generatedAt: new Date().toISOString(),
}, null, 2)}\n`)
