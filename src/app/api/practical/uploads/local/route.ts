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
    putLocalMediaObject(payload, body, request.headers.get('content-type'))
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
  const object = readLocalMediaObject(payload)
  if (!object) return NextResponse.json({ error: 'Không tìm thấy tệp.' }, { status: 404 })
  const body = object.body.buffer.slice(object.body.byteOffset, object.body.byteOffset + object.body.byteLength) as ArrayBuffer
  return new NextResponse(body, {
    headers: {
      'Content-Type': object.contentType,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
