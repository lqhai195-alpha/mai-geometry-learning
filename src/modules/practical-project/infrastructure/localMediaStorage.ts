import { createHmac, timingSafeEqual } from 'node:crypto'
import { runtimeEnvValue } from '@/core/config/runtimeEnv'
import type { MediaStorage, MediaUploadIntent, StoredMediaMetadata } from './mediaStorage'

type LocalObject = { body: Uint8Array; contentType: string; createdAt: number }
type TokenPayload = { action: 'put' | 'get'; key: string; mimeType?: string; byteSize?: number; exp: number }

const globalStore = globalThis as unknown as { __practicalLocalMedia?: Map<string, LocalObject> }
const objects = globalStore.__practicalLocalMedia ?? new Map<string, LocalObject>()
globalStore.__practicalLocalMedia = objects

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

export function putLocalMediaObject(payload: TokenPayload, body: Uint8Array, contentType: string | null): void {
  if (payload.action !== 'put' || payload.byteSize !== body.byteLength || payload.mimeType !== contentType) {
    throw new Error('LOCAL_MEDIA_UPLOAD_MISMATCH')
  }
  objects.set(payload.key, { body, contentType, createdAt: Math.floor(Date.now() / 1000) })
}

export function readLocalMediaObject(payload: TokenPayload): LocalObject | null {
  if (payload.action !== 'get') return null
  return objects.get(payload.key) ?? null
}

export class LocalMediaStorage implements MediaStorage {
  async put(objectKey: string, body: Uint8Array, mimeType: string): Promise<void> {
    objects.set(objectKey, { body, contentType: mimeType, createdAt: Math.floor(Date.now() / 1000) })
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
    const object = objects.get(objectKey)
    return object ? { key: objectKey, byteSize: object.body.byteLength, contentType: object.contentType } : null
  }

  async getRange(objectKey: string, offset: number, length: number): Promise<Uint8Array | null> {
    const object = objects.get(objectKey)
    return object ? object.body.slice(offset, offset + length) : null
  }

  async createReadUrl(objectKey: string, expiresInSeconds = 5 * 60) {
    const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds
    const token = createToken({ action: 'get', key: objectKey, exp: expiresAt })
    return { url: `/api/practical/uploads/local?token=${encodeURIComponent(token)}`, expiresAt }
  }

  async delete(objectKey: string): Promise<void> {
    objects.delete(objectKey)
  }
}
