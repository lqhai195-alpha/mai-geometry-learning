import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { GET, PUT } from '@/app/api/practical/uploads/local/route'
import { LocalMediaStorage } from './localMediaStorage'

let directory: string
const previousDirectory = process.env.LOCAL_MEDIA_DIR

describe('local media storage', () => {
  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'mai-local-media-'))
    process.env.LOCAL_MEDIA_DIR = directory
  })

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true })
    if (previousDirectory === undefined) delete process.env.LOCAL_MEDIA_DIR
    else process.env.LOCAL_MEDIA_DIR = previousDirectory
  })

  it('serves an uploaded image from disk through a new storage instance', async () => {
    const key = 'real-world/student/rectangular_prism/answer/photo.gif'
    const image = new Uint8Array([71, 73, 70, 56, 57, 97, 1, 0, 1, 0])
    const storage = new LocalMediaStorage()
    const intent = await storage.createUploadIntent({ objectKey: key, mimeType: 'image/gif', byteSize: image.length })
    const upload = await PUT(new Request(new URL(intent.url, 'http://localhost'), {
      method: 'PUT', headers: intent.headers, body: image,
    }))
    expect(upload.status).toBe(204)

    const reopened = new LocalMediaStorage()
    expect(await reopened.head(key)).toMatchObject({ byteSize: image.length, contentType: 'image/gif' })
    expect(await reopened.getRange(key, 0, 6)).toEqual(image.slice(0, 6))
    const readUrl = await reopened.createReadUrl(key)
    const response = await GET(new Request(new URL(readUrl.url, 'http://localhost')))
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/gif')
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(image)

    const rangeResponse = await GET(new Request(new URL(readUrl.url, 'http://localhost'), { headers: { Range: 'bytes=2-5' } }))
    expect(rangeResponse.status).toBe(206)
    expect(rangeResponse.headers.get('content-range')).toBe(`bytes 2-5/${image.length}`)
    expect(new Uint8Array(await rangeResponse.arrayBuffer())).toEqual(image.slice(2, 6))
  })
})
