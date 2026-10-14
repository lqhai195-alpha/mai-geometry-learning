import { NextResponse } from 'next/server'
import { parseLocalMediaToken, putLocalMediaObject, readLocalMediaObject } from '@/modules/practical-project/infrastructure/localMediaStorage'

export const runtime = 'nodejs'

function requireDevelopment() {
  return process.env.NODE_ENV !== 'production'
}

export async function PUT(request: Request) {
  if (!requireDevelopment()) return NextResponse.json({ error: 'Không tìm thấy.' }, { status: 404 })
  const token = new URL(request.url).searchParams.get('token') ?? ''
  const payload = parseLocalMediaToken(token)
  if (!payload || payload.action !== 'put') return NextResponse.json({ error: 'Liên kết tải lên không hợp lệ hoặc đã hết hạn.' }, { status: 403 })
  const body = new Uint8Array(await request.arrayBuffer())
  try {
    await putLocalMediaObject(payload, body, request.headers.get('content-type'))
  } catch {
    return NextResponse.json({ error: 'Tệp tải lên không khớp thông tin đã đăng ký.' }, { status: 400 })
  }
  return new NextResponse(null, { status: 204 })
}

export async function GET(request: Request) {
  if (!requireDevelopment()) return NextResponse.json({ error: 'Không tìm thấy.' }, { status: 404 })
  const token = new URL(request.url).searchParams.get('token') ?? ''
  const payload = parseLocalMediaToken(token)
  if (!payload || payload.action !== 'get') return NextResponse.json({ error: 'Liên kết xem không hợp lệ hoặc đã hết hạn.' }, { status: 403 })
  const object = await readLocalMediaObject(payload)
  if (!object) return NextResponse.json({ error: 'Không tìm thấy tệp.' }, { status: 404 })
  const size = object.body.byteLength
  const headers = {
    'Content-Type': object.contentType,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Accept-Ranges': 'bytes',
  }
  const range = request.headers.get('range')
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range)
    const first = match?.[1] ?? ''
    const last = match?.[2] ?? ''
    const start = first ? Number(first) : Math.max(0, size - Number(last))
    const end = last && first ? Math.min(size - 1, Number(last)) : size - 1
    if (!match || (!first && !last) || !Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= size) {
      return new NextResponse(null, { status: 416, headers: { ...headers, 'Content-Range': `bytes */${size}` } })
    }
    const slice = object.body.slice(start, end + 1)
    return new NextResponse(slice.buffer.slice(slice.byteOffset, slice.byteOffset + slice.byteLength) as ArrayBuffer, {
      status: 206,
      headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(slice.byteLength) },
    })
  }
  const body = object.body.buffer.slice(object.body.byteOffset, object.body.byteOffset + size) as ArrayBuffer
  return new NextResponse(body, {
    headers: {
      ...headers,
      'Content-Length': String(size),
    },
  })
}
