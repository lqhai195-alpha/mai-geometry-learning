import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { mkdir, open, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { runtimeEnvValue } from '@/core/config/runtimeEnv'
import type { MediaStorage, MediaUploadIntent, StoredMediaMetadata } from './mediaStorage'

type LocalObject = { body: Uint8Array; contentType: string }
type LocalMetadata = { contentType: string }
type TokenPayload = { action: 'put' | 'get'; key: string; mimeType?: string; byteSize?: number; exp: number }

function mediaDirectory(): string {
  return process.env.LOCAL_MEDIA_DIR || join(process.cwd(), '.local-data', 'media')
}

function paths(key: string) {
  const digest = createHash('sha256').update(key).digest('hex')
  const base = join(mediaDirectory(), digest)
  return { body: `${base}.bin`, metadata: `${base}.json` }
}

async function metadataFor(key: string): Promise<LocalMetadata | null> {
  try {
    const metadata = JSON.parse(await readFile(paths(key).metadata, 'utf8')) as LocalMetadata
    return typeof metadata.contentType === 'string' ? metadata : null
  } catch {
    return null
  }
}

async function store(key: string, body: Uint8Array, contentType: string): Promise<void> {
  const target = paths(key)
  const suffix = `.${randomUUID()}.tmp`
  await mkdir(mediaDirectory(), { recursive: true })
  try {
    await writeFile(target.body + suffix, body)
    await writeFile(target.metadata + suffix, JSON.stringify({ contentType }))
    await rename(target.body + suffix, target.body)
    await rename(target.metadata + suffix, target.metadata)
  } finally {
    await Promise.all([unlink(target.body + suffix).catch(() => undefined), unlink(target.metadata + suffix).catch(() => undefined)])
  }
}

function signingSecret(): string {
  return runtimeEnvValue('AUTH_SECRET') ?? 'local-practical-media-development-only'
}

function sign(encoded: string): string {
  return createHmac('sha256', signingSecret()).update(encoded).digest('base64url')
}

function createToken(payload: TokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${encoded}.${sign(encoded)}`
}

export function parseLocalMediaToken(token: string): TokenPayload | null {
  const [encoded, signature] = token.split('.')
  if (!encoded || !signature) return null
  const expected = Buffer.from(sign(encoded))
  const actual = Buffer.from(signature)
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload
    if (!payload.key || !['put', 'get'].includes(payload.action) || payload.exp < Math.floor(Date.now() / 1000)) return null
    return payload
  } catch {
    return null
  }
}

export async function putLocalMediaObject(payload: TokenPayload, body: Uint8Array, contentType: string | null): Promise<void> {
  if (payload.action !== 'put' || payload.byteSize !== body.byteLength || payload.mimeType !== contentType) {
    throw new Error('LOCAL_MEDIA_UPLOAD_MISMATCH')
  }
  await store(payload.key, body, contentType)
}

export async function readLocalMediaObject(payload: TokenPayload): Promise<LocalObject | null> {
  if (payload.action !== 'get') return null
  const metadata = await metadataFor(payload.key)
  if (!metadata) return null
  try {
    return { body: await readFile(paths(payload.key).body), contentType: metadata.contentType }
  } catch {
    return null
  }
}

export class LocalMediaStorage implements MediaStorage {
  async put(objectKey: string, body: Uint8Array, mimeType: string): Promise<void> {
    await store(objectKey, body, mimeType)
  }

  async createUploadIntent(input: { objectKey: string; mimeType: string; byteSize: number; expiresInSeconds?: number }): Promise<MediaUploadIntent> {
    const expiresAt = Math.floor(Date.now() / 1000) + (input.expiresInSeconds ?? 10 * 60)
    const token = createToken({ action: 'put', key: input.objectKey, mimeType: input.mimeType, byteSize: input.byteSize, exp: expiresAt })
    return {
      method: 'PUT',
      url: `/api/practical/uploads/local?token=${encodeURIComponent(token)}`,
      headers: { 'Content-Type': input.mimeType },
      expiresAt,
    }
  }

  async head(objectKey: string): Promise<StoredMediaMetadata | null> {
    const metadata = await metadataFor(objectKey)
    if (!metadata) return null
    try {
      const file = await stat(paths(objectKey).body)
      return { key: objectKey, byteSize: file.size, contentType: metadata.contentType }
    } catch {
      return null
    }
  }

  async getRange(objectKey: string, offset: number, length: number): Promise<Uint8Array | null> {
    if (!(await metadataFor(objectKey))) return null
    try {
      const file = await open(paths(objectKey).body, 'r')
      try {
        const buffer = Buffer.alloc(length)
        const { bytesRead } = await file.read(buffer, 0, length, offset)
        return new Uint8Array(buffer.subarray(0, bytesRead))
      } finally {
        await file.close()
      }
    } catch {
      return null
    }
  }

  async createReadUrl(objectKey: string, expiresInSeconds = 5 * 60) {
    const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds
    const token = createToken({ action: 'get', key: objectKey, exp: expiresAt })
    return { url: `/api/practical/uploads/local?token=${encodeURIComponent(token)}`, expiresAt }
  }

  async delete(objectKey: string): Promise<void> {
    const target = paths(objectKey)
    await Promise.all([unlink(target.body).catch(() => undefined), unlink(target.metadata).catch(() => undefined)])
  }
}
