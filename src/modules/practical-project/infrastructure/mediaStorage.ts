export type MediaUploadIntent = {
  method: 'PUT'
  url: string
  headers: Record<string, string>
  expiresAt: number
}

export type StoredMediaMetadata = {
  key: string
  byteSize: number
  contentType: string | null
}

export interface MediaStorage {
  createUploadIntent(input: {
    objectKey: string
    mimeType: string
    byteSize: number
    expiresInSeconds?: number
  }): Promise<MediaUploadIntent>
  head(objectKey: string): Promise<StoredMediaMetadata | null>
  getRange(objectKey: string, offset: number, length: number): Promise<Uint8Array | null>
  createReadUrl(objectKey: string, expiresInSeconds?: number): Promise<{ url: string; expiresAt: number }>
  delete(objectKey: string): Promise<void>
}

export class MediaStorageConfigurationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'MediaStorageConfigurationError'
  }
}
