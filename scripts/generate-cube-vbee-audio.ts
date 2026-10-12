import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import {
  CUBE_NARRATIONS,
  getCubeNarration,
  type CubeNarrationEntry,
} from '../src/modules/learning/presentation/cubeNarration'
import { VBEE_AUDIO_CONFIG } from '../src/modules/learning/audio/vbeeAudioConfig'

const VBEE_TTS_URL = 'https://api.vbee.vn/v1/tts'
const OUTPUT_REVISION = 2
const DEFAULT_SPEED = VBEE_AUDIO_CONFIG.speed
const SAMPLE_TARGET = getCubeNarration('A1', 'vertex')

const SAMPLE_VOICES = [
  {
    code: 'hn_female_ngochuyen_full_48k-fhg',
    label: 'HN - Ngoc Huyen',
    slug: 'hn-ngoc-huyen',
  },
  {
    code: 'hn_female_maiphuong_vdts_48k-fhg',
    label: 'HN - Mai Phuong',
    slug: 'hn-mai-phuong',
  },
  {
    code: 'sg_female_tuongvy_call_44k-fhg',
    label: 'SG - Tuong Vy',
    slug: 'sg-tuong-vy',
  },
] as const

interface VbeeCredentials {
  appId: string
  accessToken: string
}

interface GenerationTarget {
  entry: CubeNarrationEntry
  fileName: string
  voiceCode?: string
  voiceLabel: string
}

function option(name: string): string | undefined {
  const prefix = `--${name}=`
  return process.argv.find((argument) => argument.startsWith(prefix))?.slice(prefix.length)
}

function requireCredentials(): VbeeCredentials {
  const appId = process.env.VBEE_APP_ID?.trim()
  const accessToken = process.env.VBEE_ACCESS_TOKEN?.trim()

  if (!appId || !accessToken) {
    throw new Error(
      'Missing VBEE_APP_ID or VBEE_ACCESS_TOKEN. Store both in .env.local; never expose them through NEXT_PUBLIC_* variables.',
    )
  }

  return { appId, accessToken }
}

async function credentialsFromFile(filePath: string): Promise<VbeeCredentials> {
  const parsed = JSON.parse(await readFile(filePath, 'utf8')) as {
    appId?: unknown
    accessToken?: unknown
  }
  const appId = typeof parsed.appId === 'string' ? parsed.appId.trim() : ''
  const accessToken = typeof parsed.accessToken === 'string' ? parsed.accessToken.trim() : ''
  if (!appId || !accessToken) {
    throw new Error('The temporary Vbee credentials file is missing appId or accessToken.')
  }
  return { appId, accessToken }
}

function parseSpeed(): number {
  const rawSpeed = option('speed') ?? process.env.VBEE_TTS_SPEED ?? String(DEFAULT_SPEED)
  const speed = Number(rawSpeed)
  if (!Number.isFinite(speed) || speed !== DEFAULT_SPEED) {
    throw new Error(`Project audio is locked to speed ${DEFAULT_SPEED}; refusing speed ${rawSpeed}.`)
  }
  return DEFAULT_SPEED
}

function makeFileName(entry: CubeNarrationEntry): string {
  return `${entry.type}-${entry.id.toLowerCase()}.mp3`
}

async function synthesize(
  credentials: VbeeCredentials,
  target: GenerationTarget,
  speed: number,
): Promise<Uint8Array> {
  const response = await fetch(VBEE_TTS_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${credentials.accessToken}`,
      'App-Id': credentials.appId,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text: target.entry.speechText,
      voiceCode: VBEE_AUDIO_CONFIG.voiceCode,
      outputFormat: VBEE_AUDIO_CONFIG.outputFormat,
      bitrate: VBEE_AUDIO_CONFIG.bitrate,
      speed,
      mode: 'sync',
    }),
  })

  const contentType = response.headers.get('content-type') ?? ''
  if (!response.ok || contentType.includes('json')) {
    const body = await response.text()
    throw new Error(`Vbee rejected ${target.fileName} (${response.status}): ${body}`)
  }

  const audio = new Uint8Array(await response.arrayBuffer())
  if (audio.byteLength < 256) {
    throw new Error(`Vbee returned an unexpectedly small audio file for ${target.fileName}.`)
  }
  return audio
}

async function existingManifestVoice(manifestPath: string): Promise<string | null> {
  try {
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8')) as { voiceCode?: unknown }
    return typeof manifest.voiceCode === 'string' ? manifest.voiceCode : null
  } catch {
    return null
  }
}

const credentialsFile = option('credentials-file')
const credentials = credentialsFile
  ? await credentialsFromFile(credentialsFile)
  : requireCredentials()
const speed = parseSpeed()
const projectRoot = process.cwd()
const outputDirectory = path.join(projectRoot, 'public', 'audio', 'cube', `v${OUTPUT_REVISION}`)
const sampleDirectory = path.join(outputDirectory, 'samples')
const generateAll = process.argv.includes('--all')
const generateDiagonals = process.argv.includes('--diagonals')

if (generateAll || generateDiagonals) {
  const requestedVoice = option('voice') ?? process.env.VBEE_VOICE_CODE?.trim()
  if (requestedVoice && requestedVoice !== VBEE_AUDIO_CONFIG.voiceCode) {
    throw new Error(`Project audio is locked to ${VBEE_AUDIO_CONFIG.voiceCode}; refusing voice ${requestedVoice}.`)
  }
  const voiceCode = VBEE_AUDIO_CONFIG.voiceCode

  const manifestPath = path.join(outputDirectory, 'manifest.json')
  const previousVoice = await existingManifestVoice(manifestPath)
  if (previousVoice && previousVoice !== voiceCode && !process.argv.includes('--overwrite')) {
    throw new Error(
      `v${OUTPUT_REVISION} already belongs to voice ${previousVoice}. Use --overwrite only after explicitly approving a replacement.`,
    )
  }

  await mkdir(outputDirectory, { recursive: true })
  const entries = generateDiagonals && !generateAll
    ? CUBE_NARRATIONS.filter((entry) => ['AC1', 'BD1', 'CA1', 'DB1'].includes(entry.id))
    : CUBE_NARRATIONS
  for (const entry of entries) {
    const fileName = makeFileName(entry)
    if (generateDiagonals && !generateAll && !process.argv.includes('--overwrite')) {
      try {
        if ((await stat(path.join(outputDirectory, fileName))).size >= 256) {
          console.log(`Kept ${fileName}`)
          continue
        }
      } catch { /* Generate a missing clip. */ }
    }
    const audio = await synthesize(credentials, {
      entry,
      fileName,
      voiceCode,
      voiceLabel: voiceCode,
    }, speed)
    await writeFile(path.join(outputDirectory, fileName), audio)
    console.log(`Generated ${fileName}`)
  }

  const clipCount = (await readdir(outputDirectory)).filter((fileName) => fileName.endsWith('.mp3')).length
  await writeFile(manifestPath, `${JSON.stringify({
    provider: 'Vbee',
    revision: OUTPUT_REVISION,
    voiceCode,
    speed,
    bitrate: VBEE_AUDIO_CONFIG.bitrate,
    outputFormat: VBEE_AUDIO_CONFIG.outputFormat,
    clipCount,
    generatedAt: new Date().toISOString(),
  }, null, 2)}\n`)
  console.log(`Verified ${clipCount} Vbee clips in ${outputDirectory}`)
} else {
  if (!SAMPLE_TARGET) throw new Error('The approved cube sample narration is missing.')

  await mkdir(sampleDirectory, { recursive: true })
  for (const voice of SAMPLE_VOICES) {
    const fileName = `${voice.slug}.mp3`
    const audio = await synthesize(credentials, {
      entry: SAMPLE_TARGET,
      fileName,
      voiceCode: voice.code,
      voiceLabel: voice.label,
    }, speed)
    await writeFile(path.join(sampleDirectory, fileName), audio)
    console.log(`Generated sample: ${voice.label}`)
  }

  await writeFile(path.join(sampleDirectory, 'manifest.json'), `${JSON.stringify({
    provider: 'Vbee',
    revision: OUTPUT_REVISION,
    sampleText: SAMPLE_TARGET.speechText,
    speed,
    bitrate: 128,
    outputFormat: 'mp3',
    voices: SAMPLE_VOICES,
    generatedAt: new Date().toISOString(),
  }, null, 2)}\n`)
  console.log(`Generated ${SAMPLE_VOICES.length} comparison samples in ${sampleDirectory}`)
}
