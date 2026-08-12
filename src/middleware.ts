// src/middleware.ts
// Server-side guards:
// - /admin and /api/admin keep the existing HTTP Basic Auth.
// - learning pages/APIs require the signed learning session cookie so direct
//   links cannot bypass the client login gate.
//
// Runs on the Edge runtime, so keep this file free of Node-only APIs.

import { NextResponse } from 'next/server'
import { checkAdminAuth, unauthorizedResponse } from '@/lib/adminAuth'
import { isPublicPreview } from '@/core/config/appMode'
import { getSessionSecret, LEARNING_SESSION_COOKIE } from '@/core/security/sessionConfig'

function base64UrlToBytes(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=')
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index)
  return bytes
}

async function isValidSignature(payload: string, signature: string): Promise<boolean> {
  const secret = getSessionSecret()
  if (!secret) return false
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  )
  try {
    const signatureBytes = Uint8Array.from(base64UrlToBytes(signature))
    return await crypto.subtle.verify(
      'HMAC',
      key,
      signatureBytes,
      new TextEncoder().encode(payload),
    )
  } catch {
    return false
  }
}

async function hasLearningSession(request: Request): Promise<boolean> {
  const header = request.headers.get('cookie') ?? ''
  const token = header
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${LEARNING_SESSION_COOKIE}=`))
    ?.slice(LEARNING_SESSION_COOKIE.length + 1)

  if (!token) return false
  const [payload, signature] = token.split('.')
  if (!payload || !signature) return false
  if (!(await isValidSignature(payload, signature))) return false

  try {
    const parsed = JSON.parse(new TextDecoder().decode(base64UrlToBytes(payload))) as { exp?: number; role?: string }
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return false
    return parsed.role === 'admin' || parsed.role === 'teacher' || parsed.role === 'student'
  } catch {
    return false
  }
}

function isAuthRoute(pathname: string) {
  return pathname.startsWith('/api/auth/')
}

function isAdminRoute(pathname: string) {
  return pathname === '/admin' || pathname.startsWith('/admin/') || pathname.startsWith('/api/admin/')
}

function isProtectedApi(pathname: string) {
  return pathname.startsWith('/api/curriculum/')
    || pathname.startsWith('/api/geo-ai/')
    || pathname.startsWith('/api/geogebra/')
    || pathname.startsWith('/api/teacher/')
    || pathname.startsWith('/api/student/')
    || pathname.startsWith('/api/classrooms')
    || pathname.startsWith('/api/assignments')
    || pathname === '/api/dashboard'
}

function isPreviewReadRoute(request: Request, pathname: string) {
  if (request.method !== 'GET') return false
  return pathname === '/api/geo-ai/shapes'
    || pathname === '/api/geo-ai/shapes/version'
    || pathname === '/api/geo-ai/shapes/showcase'
    || pathname.startsWith('/api/geo-ai/shapes/')
    || pathname === '/api/geo-ai/examples'
    || pathname === '/api/curriculum/lessons'
    || pathname.startsWith('/api/curriculum/lessons/')
    || pathname === '/api/dashboard'
}

export async function middleware(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const { pathname } = url

  if (isAdminRoute(pathname)) {
    const result = checkAdminAuth(request)
    return result.ok ? NextResponse.next() : unauthorizedResponse(result.status)
  }

  if (isAuthRoute(pathname)) return NextResponse.next()

  // Preview exposes only static/read-only curriculum endpoints. Mutations,
  // account data, paid AI and TTS remain protected.
  if (isPublicPreview()) {
    if (!pathname.startsWith('/api/') || isPreviewReadRoute(request, pathname)) {
      return NextResponse.next()
    }
    return NextResponse.json({ error: 'Tính năng này bị tắt trong bản xem thử.' }, { status: 403 })
  }

  if (isProtectedApi(pathname) && !getSessionSecret()) {
    return NextResponse.json({ error: 'Hệ thống xác thực chưa được cấu hình.' }, { status: 503 })
  }

  const ok = await hasLearningSession(request)

  if (isProtectedApi(pathname) && !ok) {
    return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 })
  }

  // The home page itself renders the login screen. Any exact/deep page link is
  // redirected home first when unauthenticated, so content cannot be shown.
  if (pathname !== '/' && !pathname.startsWith('/api/') && !ok) {
    const loginUrl = new URL('/', request.url)
    loginUrl.searchParams.set('next', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/api/:path*',
    '/geo-v1/:path*',
    '/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|css|js|map|txt|csv|json)$).*)',
  ],
}
