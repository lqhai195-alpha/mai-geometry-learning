import { AwsClient } from 'aws4fetch'
import type { MediaStorage, MediaUploadIntent, StoredMediaMetadata } from './mediaStorage'

type R2ObjectLike = {
  key: string
  size: number
  httpMetadata?: { contentType?: string }
  arrayBuffer?: () => Promise<ArrayBuffer>
}

export type R2BucketLike = {
  head(key: string): Promise<R2ObjectLike | null>
  get(key: string, options?: { range?: { offset: number; length: number } }): Promise<R2ObjectLike | null>
  put(key: string, body: Uint8Array, options: { httpMetadata: { contentType: string } }): Promise<unknown>
  delete(key: string): Promise<void>
}

function objectUrl(accountId: string, bucketName: string, objectKey: string): string {
  const encodedKey = objectKey.split('/').map(encodeURIComponent).join('/')
  return `https://${accountId}.r2.cloudflarestorage.com/${bucketName}/${encodedKey}`
}

export class R2MediaStorage implements MediaStorage {
  private readonly signer: AwsClient

  constructor(private readonly config: {
    accountId: string
    bucketName: string
    accessKeyId: string
    secretAccessKey: string
    bucket: R2BucketLike
  }) {
    this.signer = new AwsClient({
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
      service: 's3',
      region: 'auto',
    })
  }

  async put(objectKey: string, body: Uint8Array, mimeType: string): Promise<void> {
    await this.config.bucket.put(objectKey, body, { httpMetadata: { contentType: mimeType } })
  }

  async createUploadIntent(input: { objectKey: string; mimeType: string; byteSize: number; expiresInSeconds?: number }): Promise<MediaUploadIntent> {
    const expiresInSeconds = input.expiresInSeconds ?? 10 * 60
    const unsignedUrl = new URL(objectUrl(this.config.accountId, this.config.bucketName, input.objectKey))
    unsignedUrl.searchParams.set('X-Amz-Expires', String(expiresInSeconds))
    const signed = await this.signer.sign(unsignedUrl.toString(), {
      method: 'PUT',
      headers: { 'Content-Type': input.mimeType },
      aws: { signQuery: true, allHeaders: true },
    })
    return {
      method: 'PUT',
      url: signed.url,
      headers: { 'Content-Type': input.mimeType },
      expiresAt: Math.floor(Date.now() / 1000) + expiresInSeconds,
    }
  }

  async head(objectKey: string): Promise<StoredMediaMetadata | null> {
    const object = await this.config.bucket.head(objectKey)
    return object ? { key: object.key, byteSize: object.size, contentType: object.httpMetadata?.contentType ?? null } : null
  }

  async getRange(objectKey: string, offset: number, length: number): Promise<Uint8Array | null> {
    const object = await this.config.bucket.get(objectKey, { range: { offset, length } })
    if (!object?.arrayBuffer) return null
    return new Uint8Array(await object.arrayBuffer())
  }

  async createReadUrl(objectKey: string, expiresInSeconds = 5 * 60) {
    const unsignedUrl = new URL(objectUrl(this.config.accountId, this.config.bucketName, objectKey))
    unsignedUrl.searchParams.set('X-Amz-Expires', String(expiresInSeconds))
    const signed = await this.signer.sign(unsignedUrl.toString(), {
      method: 'GET',
      aws: { signQuery: true },
    })
    return { url: signed.url, expiresAt: Math.floor(Date.now() / 1000) + expiresInSeconds }
  }

  async delete(objectKey: string): Promise<void> {
    await this.config.bucket.delete(objectKey)
  }
}
